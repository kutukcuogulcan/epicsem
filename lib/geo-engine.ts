import type { Country } from "@/lib/country";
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

/** Motorun son canlı çağrı sonucu (null = başarılı); geo-run kalıcı yazar. Bu dosya istemciye de girdiği için db import edilmez. */
export const lastEngineError = new Map<EngineId, string | null>();
import { simulateResponse } from "./geo-demo";
import { analyzeResponse, extractCitations } from "./geo-analyze";
import { brandSentiment } from "./brand-perception";
import { brandMentioned, rankTrackedBrands } from "./text-match";
import { classifyDomain, isRetailSource } from "./source-type";

export interface BrandInput {
  name: string;
  domain: string;
  /** Extra names that also count as this brand being named (Kart: Marka tespiti §2) — e.g. a
   * shortened/commonly-used form ("İşbank" for "Türkiye İş Bankası"). Optional, defaults to none. */
  aliases?: string[];
}

const ALL_ENGINES: EngineId[] = ["openai", "anthropic", "google", "perplexity", "deepseek", "xai", "meta", "microsoft", "google_aio"];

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
  topic: string = "Genel",
  country?: Country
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
      let retrieved: string[] = [];
      let products: import("@/types").ShoppingProduct[] = [];

      if (demo || !provider.isConfigured()) {
        const sim = simulateResponse(promptText, engineId, brand.name, brand.domain, competitors);
        text = sim.text;
        model = sim.model;
      } else {
        try {
          const res = await provider.run(promptText, { search: true, country });
          text = res.text;
          model = res.model;
          sources = res.sources ?? [];
          queries = res.queries ?? [];
          retrieved = (res.retrieved ?? []).filter((u) => /^https?:\/\//i.test(u)).slice(0, 40);
          products = res.products ?? [];
          lastEngineError.set(engineId, null);
        } catch (err) {
          lastEngineError.set(engineId, err instanceof Error ? err.message : String(err));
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
        ...(retrieved.length ? { retrieved } : {}),
        ...(products.length ? { shoppingProducts: products } : {}),
        ...(country ? { country: country.iso } : {}),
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
 * - Duygu her marka için, adının geçtiği cümlelerden (brandSentiment).
 */
export function summarizeVisibility(
  runs: GeoRunResult[],
  brands: BrandInput[]
): GeoVisibilitySummary[] {
  const totalRuns = runs.length || 1;
  const ranks = runs.map((r) => rankTrackedBrands(r.responseText, brands, r.mentioned));

  return brands.map((brand) => {
    const hitIdx = runs.map((_, i) => i).filter((i) => ranks[i].has(brand.name));
    const positions = hitIdx.map((i) => ranks[i].get(brand.name)!);
    const sentiments = hitIdx.map((i) => brandSentiment(runs[i].responseText, brand) ?? 50);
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

export { classifyDomain };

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
  const retrievedIn = new Map<string, Set<number>>();
  const gapIn = new Map<string, number>();
  const hostOf = (u: string) => {
    try {
      return new URL(u).hostname.toLowerCase().replace(/^www\./, "");
    } catch {
      return "";
    }
  };

  runs.forEach((run, runIdx) => {
    // Baktığı: aramada okunan + kaynak gösterilen sayfaların siteleri (cevap başına bir kez).
    for (const d of new Set([...(run.retrieved ?? []).map(hostOf), ...run.citations.map((c) => c.domain)].filter(Boolean))) {
      if (!retrievedIn.has(d)) retrievedIn.set(d, new Set());
      retrievedIn.get(d)!.add(runIdx);
      if (!run.mentioned && competitors.some((c) => brandMentioned(run.responseText, c))) gapIn.set(d, (gapIn.get(d) ?? 0) + 1);
    }
    for (const citation of run.citations) {
      counts.set(citation.domain, (counts.get(citation.domain) ?? 0) + 1);
      urlsOf.set(citation.domain, [...(urlsOf.get(citation.domain) ?? []), citation.url]);
      if (!chatsCitedIn.has(citation.domain)) chatsCitedIn.set(citation.domain, new Set());
      chatsCitedIn.get(citation.domain)!.add(runIdx);
    }
  });

  const totalCitations = Array.from(counts.values()).reduce((a, b) => a + b, 0) || 1;

  // Yalnızca baktığı (kaynak göstermediği) siteler de listede: "okuyor ama göstermiyor" bilgisi burada.
  for (const d of retrievedIn.keys()) if (!counts.has(d)) counts.set(d, 0);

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
        chatsRetrieved: retrievedIn.get(domain)?.size ?? chatsCited,
        chatsGap: gapIn.get(domain) ?? 0,
      };
    })
    .sort((a, b) => b.count - a.count || (b.chatsRetrieved ?? 0) - (a.chatsRetrieved ?? 0));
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
