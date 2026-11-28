import type {
  EngineId,
  GeoRunResult,
  GeoVisibilitySummary,
  SourceDomainStat,
  SourceDomainType,
  TopicVisibility,
  UrlStat,
  UrlType,
} from "@/types";
import { PROVIDERS, isDemoMode } from "./geo-providers";
import { simulateResponse } from "./geo-demo";
import { analyzeResponse, extractCitations } from "./geo-analyze";
import { brandMentioned, rankTrackedBrands } from "./text-match";
import { isRetailSource } from "./source-type";

export interface BrandInput {
  name: string;
  domain: string;
  /** Extra names that also count as this brand being named (Kart: Marka tespiti §2) — e.g. a
   * shortened/commonly-used form ("İşbank" for "Türkiye İş Bankası"). Optional, defaults to none. */
  aliases?: string[];
}

const ALL_ENGINES: EngineId[] = ["openai", "anthropic", "google", "perplexity", "deepseek", "xai", "meta", "microsoft"];

/** Below this many chats (prompt × engine × run), a metric is statistically too noisy to trust —
 * Kart: Overview/Domain/URL metrics spec §10 ("Sohbet sayısı < 10 ise değer gri + yetersiz veri"). */
export const MIN_CHATS_FOR_RELIABLE_METRIC = 10;

/** A prompt "names" the brand when its own text contains the brand name — vs. a discovery-style
 * prompt ("en iyi ... markaları") someone who's never heard of the brand would plausibly ask. */
export function isBrandedPrompt(promptText: string, brandName: string): boolean {
  return brandMentioned(promptText, { name: brandName });
}

/** Runs one prompt across every configured engine (or the demo simulator) and analyzes each response. */
export async function runPromptAcrossEngines(
  promptText: string,
  brand: BrandInput,
  competitors: BrandInput[],
  engines: EngineId[] = ALL_ENGINES,
  topic: string = "Genel"
): Promise<GeoRunResult[]> {
  const demo = isDemoMode();
  const branded = isBrandedPrompt(promptText, brand.name);
  // Gerçek modda anahtarı olmayan motorlar SİMÜLE EDİLMEZ, atlanır — aksi halde sahte
  // cevaplar gerçek sonuçlarla karışıp panodaki görünürlüğü bozar.
  const activeEngines = demo ? engines : engines.filter((e) => PROVIDERS[e].isConfigured());

  const results = await Promise.all(
    activeEngines.map(async (engineId): Promise<GeoRunResult | null> => {
      const provider = PROVIDERS[engineId];
      let text: string;
      let model: string;
      let sources: string[] = [];
      let queries: string[] = [];

      if (demo || !provider.isConfigured()) {
        const sim = simulateResponse(promptText, engineId, brand.name, brand.domain, competitors);
        text = sim.text;
        model = sim.model;
      } else {
        try {
          const res = await provider.run(promptText, { search: true });
          text = res.text;
          model = res.model;
          sources = res.sources ?? [];
          queries = res.queries ?? [];
        } catch (err) {
          // Canlı çağrı başarısızsa bu motor-prompt sonucu atlanır (sahte veri yazılmaz).
          console.error(`[geo] ${engineId} çağrısı başarısız:`, err instanceof Error ? err.message : err);
          return null;
        }
      }

      const analyzed = analyzeResponse(text, brand.name, brand.domain, brand.aliases ?? []);
      // Web aramasının gösterdiği kaynaklar (metinde link olarak geçmese de) kaynak listesine eklenir.
      for (const c of extractCitations(sources.join("\n"), brand.domain)) if (!analyzed.citations.some((x) => x.url === c.url)) analyzed.citations.push(c);

      return {
        engine: engineId,
        model,
        promptText,
        topic,
        branded,
        mentioned: analyzed.mentioned,
        position: analyzed.position,
        sentiment: analyzed.sentiment,
        responseText: text,
        citations: analyzed.citations,
        ...(queries.length ? { searchQueries: queries } : {}),
      };
    })
  );

  return results.filter((r): r is GeoRunResult => r !== null);
}

/** Own-brand visibility broken down by prompt topic — mentioned is always computed against the
 * primary brand (see analyzeResponse call above), so it can be rolled up directly per topic. */
export function summarizeByTopic(runs: GeoRunResult[]): TopicVisibility[] {
  const byTopic = new Map<string, GeoRunResult[]>();
  for (const run of runs) {
    const key = run.topic || "Genel";
    if (!byTopic.has(key)) byTopic.set(key, []);
    byTopic.get(key)!.push(run);
  }

  return Array.from(byTopic.entries())
    .map(([topic, topicRuns]) => {
      const mentionedCount = topicRuns.filter((r) => r.mentioned).length;
      return {
        topic,
        visibility: topicRuns.length ? mentionedCount / topicRuns.length : 0,
        mentionedCount,
        totalCount: topicRuns.length,
      };
    })
    .sort((a, b) => b.totalCount - a.totalCount);
}

/** Aggregates a set of GeoRunResults (across prompts/engines) into per-brand visibility metrics. */
/**
 * Marka bazında görünürlük özeti. `brands[0]` projenin kendi markasıdır.
 * - Kendi marka: analizden gelen `mentioned` bayrağı (takma adlar dahil).
 * - Rakipler: cevap metninde adın geçmesi (eskiden yanlışlıkla "rakip VE sen anıldın" sayılıyordu).
 * - Pozisyon: cevapta takip edilen markalar arasındaki sıra (rankTrackedBrands) — GEO panosuyla aynı.
 * - Duygu yalnızca kendi marka için ölçülür; rakiplerde null.
 */
export function summarizeVisibility(
  runs: GeoRunResult[],
  brands: BrandInput[]
): GeoVisibilitySummary[] {
  const totalRuns = runs.length || 1;
  const ranks = runs.map((r) => rankTrackedBrands(r.responseText, brands, r.mentioned));

  return brands.map((brand, bi) => {
    const isOwn = bi === 0;
    const hitIdx = runs.map((_, i) => i).filter((i) => ranks[i].has(brand.name));
    const positions = hitIdx.map((i) => ranks[i].get(brand.name)!);
    const sentiments = isOwn ? hitIdx.map((i) => runs[i].sentiment).filter((s): s is number => s != null) : [];
    const citationCount = runs.reduce(
      (sum, r) => sum + r.citations.filter((c) => c.domain === brand.domain.replace(/^www\./i, "")).length,
      0
    );

    return {
      brand: brand.name,
      domain: brand.domain,
      visibility: hitIdx.length / totalRuns,
      shareOfVoice: 0, // filled in by computeShareOfVoice once all brands are known
      avgPosition: positions.length ? positions.reduce((a, b) => a + b, 0) / positions.length : null,
      avgSentiment: sentiments.length ? Math.round(sentiments.reduce((a, b) => a + b, 0) / sentiments.length) : null,
      citationCount,
    };
  });
}

export function computeShareOfVoice(summaries: GeoVisibilitySummary[]): GeoVisibilitySummary[] {
  const totalMentions = summaries.reduce((sum, s) => sum + s.visibility, 0);
  if (totalMentions === 0) return summaries;
  return summaries.map((s) => ({ ...s, shareOfVoice: s.visibility / totalMentions }));
}

// Domains that are almost always user-generated content platforms rather than
// brand-owned or editorial sources — mirrors the "UGC" bucket in Peec-style dashboards.
const UGC_DOMAINS = ["reddit.com", "youtube.com", "quora.com", "medium.com", "x.com", "twitter.com", "facebook.com", "instagram.com", "tiktok.com", "ekşisözlük.com", "eksisozluk.com"];
// Encyclopedic/dictionary-style reference sources — distinct from official institutions (below).
const REFERENCE_HINTS = ["wikipedia.org", "britannica.com", "sozluk.gov.tr"];
// Public-sector / official-institution domains — Kart §8's "Kamu/Kurum", kept separate from the
// encyclopedic "Referans" bucket per the spec's 8-category split.
// .org.tr kamu kurumları da var (TSE, BDDK, TOBB): .gov.tr değiller ama resmi kaynak.
const GOVERNMENT_HINTS = [".gov", ".gov.tr", ".edu", ".edu.tr", ".mil", ".mil.tr", ".bel.tr", ".k12.tr", ".pol.tr", ".tsk.tr", "tse.org.tr", "bddk.org.tr", "tobb.org.tr"];
// A deliberately small, known-incomplete list of recognizable news/media outlets (TR + EN) —
// "Editoryal" per Kart §8. Anything not on this list falls through to "Kurumsal"/"Diğer" below;
// this is a heuristic seed list, not a verified classification — a manual-override UI (also
// called for in §8) is still pending, so treat any Editoryal/Kurumsal split as a starting point.
const EDITORIAL_HINTS = [
  "hurriyet.com.tr", "milliyet.com.tr", "sabah.com.tr", "ntv.com.tr", "cnnturk.com", "sozcu.com.tr",
  "haberturk.com", "cumhuriyet.com.tr", "webtekno.com", "donanimhaber.com", "shiftdelete.net",
  "forbes.com", "techcrunch.com", "nytimes.com", "bbc.com", "theverge.com", "wired.com", "bloomberg.com",
];

/** Domain-type taxonomy — Kart: Overview/Domain/URL metrics spec §8 ("Domain tipi: Biz, Rakip,
 * Kurumsal, Editoryal, Kamu/Kurum, UGC, Referans, Diğer"). "Kurumsal" is the default bucket for a
 * citation that isn't UGC/Reference/Government/Editorial/You/Competitor — most real-world sources
 * cited by AI answers that aren't big-name media ARE some other organization's own site (a
 * supplier, a review platform, a local business) rather than genuine miscellany, so that's the
 * more useful default than lumping everything into "Diğer". The spec also calls for a manual
 * override ("Kullanıcı her ikisini de elle değiştirebilir") — not yet built; flagged as pending. */
export function classifyDomain(domain: string, brandDomain: string, competitorDomains: string[]): SourceDomainType {
  const clean = domain.replace(/^www\./i, "");
  const own = brandDomain.replace(/^www\./i, "");
  // Alt alan adları da sahibine aittir (vetcenter.purina.com.tr → Sen).
  const sameSite = (d: string) => !!d && (clean === d || clean.endsWith("." + d));
  if (sameSite(own)) return "You";
  if (competitorDomains.some((c) => sameSite(c.replace(/^www\./i, "")))) return "Competitor";
  if (GOVERNMENT_HINTS.some((g) => clean.endsWith(g))) return "Government";
  if (REFERENCE_HINTS.some((r) => clean.endsWith(r))) return "Reference";
  if (UGC_DOMAINS.some((u) => clean.endsWith(u))) return "UGC";
  if (EDITORIAL_HINTS.some((e) => clean.endsWith(e))) return "Editorial";
  if (/(haber|gazete|news)/.test(clean.split(".")[0])) return "Editorial"; // listede olmayan haber siteleri (otobanhaber.com.tr)
  if (!clean || clean.length < 3) return "Other";
  return "Corporate";
}

/** URL-type taxonomy — Kart §8 ("URL tipi: Ana sayfa, Kategori, Ürün, Listicle, Karşılaştırma,
 * Profil, Alternatif, Tartışma, Nasıl yapılır, Makale, Diğer"). Pattern-matched off the URL's own
 * path/query — a heuristic over real URLs (never a fabricated label), same caveat as domain
 * classification: a manual override is still pending. */
export function classifyUrlType(url: string, domainType: SourceDomainType): UrlType {
  let path = "";
  try {
    const u = new URL(url);
    path = `${u.pathname}${u.search}`.toLowerCase();
  } catch {
    return "Other";
  }
  // \w* after each Turkish root tolerates agglutinated suffixes in a URL slug
  // ("alternatifleri", "kategorisi") without needing every inflected form spelled out.
  if (domainType === "UGC" || /\/(forum|thread|topic|soru-cevap|t\/)/.test(path)) return "Discussion";
  if (path === "" || path === "/" || /^\/(index\.html?)?$/.test(path)) return "Home";
  if (/\b(vs|versus|karsilastirma\w*|karşılaştırma\w*|compare\w*|comparison\w*)\b/.test(path)) return "Comparison";
  if (/\b(alternative\w*|alternatif\w*)\b/.test(path)) return "Alternative";
  if (/\b(how-to|howto|nasil\w*|nasıl\w*|rehber\w*|guide\w*|kilavuz\w*|kılavuz\w*)\b/.test(path)) return "HowTo";
  if (/\b(top|best|en-iyi|en-cok|en-çok|listicle\w*)\b/.test(path) || /-\d{1,3}-/.test(path)) return "Listicle";
  if (/\b(profile\w*|profil\w*|hakkimizda\w*|hakkımızda\w*|about\w*|author\w*|yazar\w*|kullanici\w*|kullanıcı\w*|user\w*)\b/.test(path))
    return "Profile";
  if (/\b(product\w*|urun\w*|ürün\w*|p\/|dp\/|sku\w*)\b/.test(path)) return "Product";
  if (/\b(category\w*|kategori\w*|collections?\w*)\b/.test(path)) return "Category";
  if (/\b(blog\w*|makale\w*|article\w*|haber\w*|news\w*)\b/.test(path)) return "Article";
  return "Other";
}

/** Aggregates every citation across all runs into a per-domain "who gets cited" breakdown.
 *
 * Kart §4's Retrieved%/Retrieval rate need a genuine "was this domain used as a source" signal
 * that's distinct from "was it cited in the response text" — the browser-based query
 * infrastructure that would capture that (🚨 card) doesn't exist yet, so those two metrics are
 * deliberately NOT computed here rather than faking them from citation data alone. Total
 * citations / Citation share / Citation rate ARE fully computable from what we already capture
 * (in-text citations), so those are implemented per the spec's exact formulas. */
export function computeSourceDistribution(
  runs: GeoRunResult[],
  brand: BrandInput,
  competitors: BrandInput[]
): SourceDomainStat[] {
  const competitorDomains = competitors.map((c) => c.domain);
  const counts = new Map<string, number>();
  const chatsCitedIn = new Map<string, Set<number>>();
  const urlsOf = new Map<string, string[]>();

  runs.forEach((run, runIdx) => {
    for (const citation of run.citations) {
      counts.set(citation.domain, (counts.get(citation.domain) ?? 0) + 1);
      urlsOf.set(citation.domain, [...(urlsOf.get(citation.domain) ?? []), citation.url]);
      if (!chatsCitedIn.has(citation.domain)) chatsCitedIn.set(citation.domain, new Set());
      chatsCitedIn.get(citation.domain)!.add(runIdx);
    }
  });

  const totalCitations = Array.from(counts.values()).reduce((a, b) => a + b, 0) || 1;

  return Array.from(counts.entries())
    .map(([domain, count]) => {
      const chatsCited = chatsCitedIn.get(domain)?.size ?? 0;
      return {
        domain,
        count,
        type: ((t) => (t === "Corporate" && isRetailSource(domain, urlsOf.get(domain) ?? []) ? "Retail" : t))(classifyDomain(domain, brand.domain, competitorDomains)) as SourceDomainType,
        citationShare: count / totalCitations,
        citationRate: chatsCited ? count / chatsCited : 0,
        chatsCited,
      };
    })
    .sort((a, b) => b.count - a.count);
}

/** Aggregates every citation into a per-URL breakdown — Kart §5 ("URL metrikleri"). Same scope
 * note as computeSourceDistribution: "Retrievals" needs the not-yet-built retrieval signal and is
 * deliberately omitted; Total citations/Citation share/Citation rate are implemented exactly. */
export function computeUrlStats(runs: GeoRunResult[], brand: BrandInput, competitors: BrandInput[]): UrlStat[] {
  const competitorDomains = competitors.map((c) => c.domain);
  const counts = new Map<string, number>();
  const domainByUrl = new Map<string, string>();
  const chatsCitedIn = new Map<string, Set<number>>();

  runs.forEach((run, runIdx) => {
    for (const citation of run.citations) {
      counts.set(citation.url, (counts.get(citation.url) ?? 0) + 1);
      domainByUrl.set(citation.url, citation.domain);
      if (!chatsCitedIn.has(citation.url)) chatsCitedIn.set(citation.url, new Set());
      chatsCitedIn.get(citation.url)!.add(runIdx);
    }
  });

  const totalCitations = Array.from(counts.values()).reduce((a, b) => a + b, 0) || 1;

  return Array.from(counts.entries())
    .map(([url, count]) => {
      const domain = domainByUrl.get(url) ?? "";
      const domainType = classifyDomain(domain, brand.domain, competitorDomains);
      const chatsCited = chatsCitedIn.get(url)?.size ?? 0;
      return {
        url,
        domain,
        type: classifyUrlType(url, domainType),
        citationShare: count / totalCitations,
        citationRate: chatsCited ? count / chatsCited : 0,
        totalCitations: count,
        chatsCited,
      };
    })
    .sort((a, b) => b.totalCitations - a.totalCitations);
}

export { ALL_ENGINES };
