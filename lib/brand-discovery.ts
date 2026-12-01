import { fetchPageSummary, normalizeUrl } from "@/lib/content-fetch";
import { crawlSite, combinedCrawlText, type SiteCrawlResult } from "@/lib/site-crawler";
import { PROVIDERS, isDemoMode } from "@/lib/geo-providers";
import { runForJsonObject } from "@/lib/llm-json";
import { PERSONA_ORDER, type PersonaKey } from "@/lib/sector-packs";
import { discoverCompetitors, buildHomeSummary } from "@/lib/competitor-discovery";

/**
 * Step 1-2 of the URL-first onboarding wizard (mirrors Peec AI's "enter a URL, we build the
 * rest" flow — tested by the user directly against pnc.com.tr, see the numbered screenshot
 * table they shared): a real page fetch (lib/content-fetch.ts — same fetch-then-extract
 * discipline as lib/article-audit.ts) grounds the brand name/description/identity/products in
 * what the site ACTUALLY says, never invented. One LLM call covers everything the wizard's
 * step-2 sub-screens (profile / products+market / audience) show, since all of it is grounded
 * in the same single page fetch — no reason to split it into separate round-trips.
 *
 * The suggested competitors are the one field that necessarily goes beyond "only what's on
 * the page" — the model is drawing on its own general industry knowledge, same as any human
 * brainstorming a competitor list. The user's own test against pnc.com.tr (a digital
 * marketing consultancy) showed Peec AI itself getting this wrong — it suggested ERP
 * software vendors (Logo, Mikro, Nebim, Uyumsoft) instead of marketing-agency competitors.
 * That's exactly why these come back editable/removable with an explicit caution note in the
 * wizard, never presented as verified fact, and why domains are left blank
 * ([NEEDS: domain] convention) rather than guessed when the model isn't confident.
 *
 * Personas are NOT freeform — they're the 3 fixed archetypes the slot-planning engine's
 * compat matrix is keyed on (lib/sector-packs.ts's PersonaKey). The model's only job here is
 * estimating what share of this brand's audience each archetype represents; it never invents
 * persona names/descriptions, so lib/slot-planner.ts's formulas always apply cleanly.
 */

export interface DiscoveredCompetitor {
  name: string;
  /** Best-guess domain, or "" when the model isn't confident — the wizard leaves this
   * editable rather than ever inventing a domain that might be wrong. */
  domain: string;
  // Kart: Web aramalı rakip bulma — lib/competitor-discovery.ts doldurur; eski (aramasız)
  // yollar ve elle eklenen satırlarda boş kalabilir.
  reason?: string;
  confidence?: number;
  faviconUrl?: string;
  verified?: boolean;
  /** false ise bu rakip onboarding'de listede durur ama takibe/prompta girmez. */
  selected?: boolean;
}

/** Seçili (veya seçim bilgisi olmayan eski kayıt) ve adı+domain'i dolu rakipler. */
export function activeCompetitorsOf<T extends { name: string; domain: string; selected?: boolean }>(list: T[]): T[] {
  return list.filter((c) => c.selected !== false && c.name && c.domain);
}

export interface DiscoveredBrand {
  brand: { name: string; domain: string };
  /** 1-2 sentence description grounded in the real fetched page content. */
  description: string;
  /** Short industry/category label, used to prompt the topic-generation step. */
  industry: string;
  /** 3-5 short Turkish adjectives describing the brand's own voice/positioning, as the
   * page itself conveys it (e.g. "güvenilir", "yenilikçi") — grounded in real copy/tone,
   * not invented traits. */
  identityAdjectives: string[];
  /** 3-6 short Turkish product/service tags the brand actually offers, per the page. */
  productTags: string[];
  /** Share (0-100, summing to 100) of each of the 3 fixed audience archetypes for this
   * brand — feeds lib/slot-planner.ts's persona-assignment formula directly. */
  personas: Record<PersonaKey, number>;
  competitors: DiscoveredCompetitor[];
  demoMode: boolean;
  model: string;
}

const PREFERRED_ORDER = ["anthropic", "openai", "google", "perplexity", "deepseek", "xai"] as const;

const EVEN_PERSONAS: Record<PersonaKey, number> = { simple: 34, informed: 33, researcher: 33 };

function pickProvider() {
  for (const id of PREFERRED_ORDER) {
    const p = PROVIDERS[id];
    if (p.isConfigured()) return p;
  }
  return null;
}

export function domainFromUrl(url: string): string {
  try {
    return new URL(normalizeUrl(url)).hostname.replace(/^www\./i, "");
  } catch {
    return url.replace(/^https?:\/\//i, "").replace(/^www\./i, "").split("/")[0];
  }
}

/** Exported for app/api/onboarding/prefill/route.ts (Kart: LLM'siz otomatik doldurma) — the
 * same last-resort "no page metadata available" brand-name guess the full AI profile step
 * already falls back to here, reused as-is so the fast Step-1 guess and the slower Step-2 AI
 * guess never silently disagree on what a bare domain's name should default to. */
export function guessNameFromDomain(domain: string): string {
  const base = domain.split(".")[0];
  return base.charAt(0).toUpperCase() + base.slice(1);
}

function demoResult(domain: string): DiscoveredBrand {
  const name = guessNameFromDomain(domain);
  return {
    brand: { name, domain },
    description: `[DEMO DATA] ${name} için gerçek bir marka özeti çıkarmak üzere bir model API anahtarı bağlanmalı — bu alan sayfa gerçekten taranıp analiz edildiğinde gerçek içerikle doldurulur.`,
    industry: "[DEMO DATA — genel kategori]",
    identityAdjectives: ["[DEMO DATA]"],
    productTags: ["[DEMO DATA]"],
    personas: EVEN_PERSONAS,
    competitors: [{ name: "[DEMO DATA]", domain: "" }],
    demoMode: true,
    model: "demo (no API key configured)",
  };
}

function buildPrompt(
  page: { url: string; title: string | null; metaDescription: string | null; bodyText: string },
  language: "tr" | "en"
): string {
  const lang = language === "en" ? "English" : "Turkish";
  return [
    `You are analyzing a real, just-fetched web page to bootstrap AI-visibility (GEO) tracking setup — the same first step a tool like Peec AI performs when a user pastes their homepage URL.`,
    ``,
    `URL: ${page.url}`,
    `Page <title>: ${page.title ?? "(none found)"}`,
    `Meta description: ${page.metaDescription ?? "(none found)"}`,
    `Visible body text (truncated): ${page.bodyText.slice(0, 4000)}`,
    ``,
    `From ONLY the real content above, extract (write every text field in ${lang}):`,
    `- "brandName": the brand/company name as it actually appears on the page (never invent one).`,
    `- "description": a 1-2 sentence ${lang} summary of what this brand/site actually does, grounded only in the text above — if the content is too thin to tell, say so plainly instead of guessing.`,
    `- "industry": a short ${lang} category label for what market/industry this brand competes in (e.g. "dijital pazarlama ajansı", "e-ticaret - kadın giyim"). Be specific and literal about what the business actually does — do not default to a generic or adjacent category.`,
    `- "identityAdjectives": 3-5 short ${lang} adjectives describing the brand's own voice/positioning as the page itself conveys it (e.g. "güvenilir", "yenilikçi", "yerel").`,
    `- "productTags": 3-6 short ${lang} tags for the specific products/services this brand actually offers per the page.`,
    `- "personaShares": estimate, for THIS brand's likely customers, what percentage falls into each of these 3 FIXED archetypes (they must sum to 100): "simple" = wants a quick recommendation, no detail; "informed" = has a specific need/feature in mind, compares options; "researcher" = compares criteria/pros-cons in depth before deciding. Respond as {"simple": 0, "informed": 0, "researcher": 0}.`,
    `- "competitors": an array of 2-4 real, well-known companies that compete in the SAME specific industry/category you identified above (this is general market knowledge, not something read off the page) — double-check each one actually operates in the same business, not just a loosely related one (e.g. an ERP software vendor is NOT a competitor to a marketing agency); for each, include "domain" only if you're confident of it, otherwise use an empty string.`,
    ``,
    `Respond with ONLY a JSON object, no markdown fences, no commentary, matching exactly:`,
    `{"brandName": "...", "description": "...", "industry": "...", "identityAdjectives": ["..."], "productTags": ["..."], "personaShares": {"simple": 0, "informed": 0, "researcher": 0}, "competitors": [{"name": "...", "domain": "..."}]}`,
  ].join("\n");
}

function normalizePersonaShares(raw: any): Record<PersonaKey, number> {
  const out: Record<PersonaKey, number> = { simple: 0, informed: 0, researcher: 0 };
  if (!raw || typeof raw !== "object") return EVEN_PERSONAS;
  for (const key of PERSONA_ORDER) {
    const v = Number(raw[key]);
    out[key] = Number.isFinite(v) ? Math.max(0, Math.round(v)) : 0;
  }
  const total = PERSONA_ORDER.reduce((sum, k) => sum + out[k], 0);
  if (total <= 0) return EVEN_PERSONAS;
  if (total !== 100) {
    // Re-normalize proportionally rather than trust the model's arithmetic.
    let running = 0;
    PERSONA_ORDER.forEach((k, i) => {
      if (i === PERSONA_ORDER.length - 1) {
        out[k] = 100 - running;
      } else {
        out[k] = Math.round((out[k] / total) * 100);
        running += out[k];
      }
    });
  }
  return out;
}

// ---------------------------------------------------------------------------------------
// Split step functions — Kart: Otomatik onboarding zinciri. The combined discoverBrandFromUrl
// below (used by the manual /api/geo/discover route) still does crawl+profile+competitors in
// one pass. The automatic background chain (lib/onboarding-engine.ts) needs these as separate,
// independently-failable, genuinely-parallel steps instead — "Tarama" (page fetch) once, then
// "Marka profili" and "Rakipler" as two separate LLM calls that both only need the same crawled
// page, so they can run with Promise.all rather than one being nested inside the other.
// ---------------------------------------------------------------------------------------

export interface BrandProfileResult {
  brand: { name: string; domain: string };
  description: string;
  industry: string;
  identityAdjectives: string[];
  productTags: string[];
  /** Sitenin açıkça hitap ettiği somut müşteri grupları ("üniversite öğrencileri", "küçük işletmeler"); sorular bunların ağzından da yazılır. */
  audiences?: string[];
  personas: Record<PersonaKey, number>;
  demoMode: boolean;
  model: string;
}

export interface CompetitorsResult {
  competitors: DiscoveredCompetitor[];
  demoMode: boolean;
  model: string;
  /** Kart: Web aramalı rakip bulma — rakipler gerçekten web aramasıyla mı bulundu. */
  webSearch?: boolean;
  stats?: { proposed: number; verified: number; droppedUnreachable: string[]; droppedDuplicate: string[] };
  /** Şirketin kendi alt markaları (AI önerisi, doğrulanmamış; proje kaydında siteye karşı doğrulanır). */
  ownBrands?: string[];
}

/** Kart step "Tarama" — split out of discoverBrandFromUrl so it can be its own tracked job.
 *
 * Kart: Hızlı ve kapsamlı tarama — now runs the full multi-page crawl (lib/site-crawler.ts's
 * crawlSite: home + sitemap/robots/llms.txt + up to 5 critical pages, in parallel, with a
 * JS/Cloudflare fallback renderer) instead of fetching only the home page. `page` is still
 * returned in its original single-object shape (home page's title/metaDescription/bodyText) so
 * existing callers/storage (onboarding_sessions.crawl_result_json) don't need a shape change;
 * `siteCrawl` carries the full multi-page result for callers that want the richer grounding
 * (runProfileStep/runCompetitorsStep below). Throws only if the home page itself can't be
 * reached at all — a single critical page failing doesn't fail the whole crawl, since
 * Promise.allSettled inside crawlSite already tolerates that.
 */
export async function runCrawlStep(rawUrl: string): Promise<{ page: Awaited<ReturnType<typeof fetchPageSummary>>; domain: string; siteCrawl: SiteCrawlResult }> {
  const url = normalizeUrl(rawUrl);
  const domain = domainFromUrl(url);
  const siteCrawl = await crawlSite(url);
  const home = siteCrawl.pages[0];
  if (home.fetchedVia === "failed" && !home.bodyText) {
    throw new Error(home.error ?? `${url} alınamadı`);
  }
  const page = { url: home.url, title: home.title, metaDescription: home.metaDescription, bodyText: home.bodyText };
  return { page, domain, siteCrawl };
}

function buildProfilePrompt(
  page: { url: string; title: string | null; metaDescription: string | null; bodyText: string },
  language: "tr" | "en",
  multiPageText?: string
): string {
  const lang = language === "en" ? "English" : "Turkish";
  // Kart: Hızlı ve kapsamlı tarama — multiPageText (lib/site-crawler.ts's combinedCrawlText)
  // already includes the home page itself (with its URL/title/meta/OG/JSON-LD) plus up to 5
  // critical pages, so it fully replaces the old single-page "Visible body text" line when
  // present. Falls back to just the home page's own fields when a caller doesn't have a full
  // site crawl (keeps this function usable on its own, e.g. from a test or a future caller).
  const contentSection = multiPageText && multiPageText.trim()
    ? [`Real, just-fetched page content (home page + up to 5 crawled critical pages):`, multiPageText]
    : [`URL: ${page.url}`, `Page <title>: ${page.title ?? "(none found)"}`, `Meta description: ${page.metaDescription ?? "(none found)"}`, `Visible body text (truncated): ${page.bodyText.slice(0, 4000)}`];
  return [
    `You are analyzing real, just-fetched web pages to bootstrap AI-visibility (GEO) tracking setup — the same first step a tool like Peec AI performs when a user pastes their homepage URL.`,
    ``,
    ...contentSection,
    ``,
    `From ONLY the real content above, extract (write every text field in ${lang}):`,
    `- "brandName": the brand/company name as it actually appears on the page (never invent one).`,
    `- "description": a 1-2 sentence ${lang} summary of what this brand/site actually does, grounded only in the text above — if the content is too thin to tell, say so plainly instead of guessing.`,
    `- "industry": a short ${lang} category label for what market/industry this brand competes in (e.g. "dijital pazarlama ajansı", "e-ticaret - kadın giyim"). Be specific and literal about what the business actually does — do not default to a generic or adjacent category.`,
    `- "identityAdjectives": 3-5 short ${lang} adjectives describing the brand's own voice/positioning as the page itself conveys it (e.g. "güvenilir", "yenilikçi", "yerel").`,
    `- "productTags": 4-8 short ${lang} tags for the specific products/services this brand actually offers per the pages — cover each main product line or site section (including business/B2B, payment/installment, app/mobile offerings if the pages show them), not just the flagship.`,
    `- "audiences": 3-6 concrete customer groups these pages explicitly serve, each tied to a real product or section (e.g. a student card → "üniversite öğrencileri", a business section → "küçük işletme sahipleri", a pet product → "evcil hayvan sahipleri"). Short ${lang} noun phrases. Only groups the pages actually show; empty list if none.`,
    `- "personaShares": estimate, for THIS brand's likely customers, what percentage falls into each of these 3 FIXED archetypes (they must sum to 100): "simple" = wants a quick recommendation, no detail; "informed" = has a specific need/feature in mind, compares options; "researcher" = compares criteria/pros-cons in depth before deciding. Respond as {"simple": 0, "informed": 0, "researcher": 0}.`,
    ``,
    `Respond with ONLY a JSON object, no markdown fences, no commentary, matching exactly:`,
    `{"brandName": "...", "description": "...", "industry": "...", "identityAdjectives": ["..."], "productTags": ["..."], "audiences": ["..."], "personaShares": {"simple": 0, "informed": 0, "researcher": 0}}`,
  ].join("\n");
}

function demoProfileResult(domain: string): BrandProfileResult {
  const name = guessNameFromDomain(domain);
  return {
    brand: { name, domain },
    description: `[DEMO DATA] ${name} için gerçek bir marka özeti çıkarmak üzere bir model API anahtarı bağlanmalı — bu alan sayfa gerçekten taranıp analiz edildiğinde gerçek içerikle doldurulur.`,
    industry: "[DEMO DATA — genel kategori]",
    identityAdjectives: ["[DEMO DATA]"],
    productTags: ["[DEMO DATA]"],
    personas: EVEN_PERSONAS,
    demoMode: true,
    model: "demo (no API key configured)",
  };
}

/** Kart step "Marka profili" — name/description/industry/identity/products/personas only, no
 * competitors (those are the separate, parallel "Rakipler" step below). */
export async function runProfileStep(
  page: { url: string; title: string | null; metaDescription: string | null; bodyText: string },
  domain: string,
  language: "tr" | "en" = "tr",
  siteCrawl?: SiteCrawlResult
): Promise<BrandProfileResult> {
  const provider = isDemoMode() ? null : pickProvider();
  if (!provider) return demoProfileResult(domain);

  const multiPageText = siteCrawl ? combinedCrawlText(siteCrawl) : undefined;
  const profilePrompt = buildProfilePrompt(page, language, multiPageText);
  const { parsed, model } = await runForJsonObject((extra) => provider.run(profilePrompt + extra, { maxTokens: 8000 }));

  const identityAdjectives: string[] = Array.isArray(parsed.identityAdjectives)
    ? parsed.identityAdjectives.filter((a: any) => typeof a === "string" && a.trim()).slice(0, 5).map((a: string) => a.trim())
    : [];
  const productTags: string[] = Array.isArray(parsed.productTags)
    ? parsed.productTags.filter((a: any) => typeof a === "string" && a.trim()).slice(0, 8).map((a: string) => a.trim())
    : [];
  const audiences: string[] = Array.isArray(parsed.audiences)
    ? parsed.audiences.filter((a: any) => typeof a === "string" && a.trim()).slice(0, 6).map((a: string) => a.trim().slice(0, 60))
    : [];

  return {
    brand: {
      name: typeof parsed.brandName === "string" && parsed.brandName.trim() ? parsed.brandName.trim() : guessNameFromDomain(domain),
      domain,
    },
    description: typeof parsed.description === "string" && parsed.description.trim() ? parsed.description.trim() : "[NEEDS: açıklama]",
    industry: typeof parsed.industry === "string" && parsed.industry.trim() ? parsed.industry.trim() : "[NEEDS: kategori]",
    identityAdjectives,
    productTags,
    audiences,
    personas: normalizePersonaShares(parsed.personaShares),
    demoMode: false,
    model,
  };
}

/** Kart step "Rakipler" — runs in parallel with "Marka profili" (both only need the same
 * crawled page). Kart: Web aramalı rakip bulma — artık modelin hafızasından değil, web araması
 * yapabilen bir LLM çağrısıyla bulunur ve her domain kodda doğrulanır (bkz.
 * lib/competitor-discovery.ts). Hâlâ düzenlenebilir/silinebilir olarak gösterilir. */
export async function runCompetitorsStep(
  page: { url: string; title: string | null; metaDescription: string | null; bodyText: string },
  domain: string,
  language: "tr" | "en" = "tr",
  siteCrawl?: SiteCrawlResult,
  country = "Türkiye"
): Promise<CompetitorsResult> {
  const multiPageText = siteCrawl ? combinedCrawlText(siteCrawl) : undefined;
  const r = await discoverCompetitors({ domain, homeSummary: buildHomeSummary(page, multiPageText), country, language });
  return { competitors: r.competitors, demoMode: r.demoMode, model: r.model, webSearch: r.webSearch, stats: r.stats, ownBrands: r.ownBrands ?? [] };
}

export async function discoverBrandFromUrl(rawUrl: string, language: "tr" | "en" = "tr"): Promise<DiscoveredBrand> {
  const url = normalizeUrl(rawUrl);
  const domain = domainFromUrl(url);

  const provider = isDemoMode() ? null : pickProvider();
  if (!provider) {
    return demoResult(domain);
  }

  // A fetch failure (dead site, blocked bot, timeout) shouldn't hard-fail the wizard — fall
  // back to a domain-only profile the user can still edit by hand in step 2.
  let page;
  try {
    page = await fetchPageSummary(url);
  } catch {
    return {
      brand: { name: guessNameFromDomain(domain), domain },
      description: "[NEEDS: sayfa taranamadı — marka açıklamasını elle girin]",
      industry: "[NEEDS: kategori — sayfa taranamadığı için belirlenemedi]",
      identityAdjectives: [],
      productTags: [],
      personas: EVEN_PERSONAS,
      competitors: [],
      demoMode: false,
      model: provider.defaultModel,
    };
  }

  const prompt = buildPrompt(page, language);
  const { parsed, model } = await runForJsonObject((extra) => provider.run(prompt + extra, { maxTokens: 8000 }));

  const competitors: DiscoveredCompetitor[] = Array.isArray(parsed.competitors)
    ? parsed.competitors
        .filter((c: any) => c && typeof c.name === "string" && c.name.trim())
        .slice(0, 4)
        .map((c: any) => ({ name: String(c.name).trim(), domain: typeof c.domain === "string" ? c.domain.trim() : "" }))
    : [];

  const identityAdjectives: string[] = Array.isArray(parsed.identityAdjectives)
    ? parsed.identityAdjectives.filter((a: any) => typeof a === "string" && a.trim()).slice(0, 5).map((a: string) => a.trim())
    : [];

  const productTags: string[] = Array.isArray(parsed.productTags)
    ? parsed.productTags.filter((a: any) => typeof a === "string" && a.trim()).slice(0, 6).map((a: string) => a.trim())
    : [];

  return {
    brand: {
      name: typeof parsed.brandName === "string" && parsed.brandName.trim() ? parsed.brandName.trim() : guessNameFromDomain(domain),
      domain,
    },
    description: typeof parsed.description === "string" && parsed.description.trim() ? parsed.description.trim() : "[NEEDS: açıklama]",
    industry: typeof parsed.industry === "string" && parsed.industry.trim() ? parsed.industry.trim() : "[NEEDS: kategori]",
    identityAdjectives,
    productTags,
    personas: normalizePersonaShares(parsed.personaShares),
    competitors,
    demoMode: false,
    model,
  };
}
