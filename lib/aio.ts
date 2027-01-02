/**
 * Google AI Overviews takibi (cloro ya da SerpApi): bir kelimede Google'ın AI özeti çıkıyor mu, markan özette geçiyor mu,
 * siten kaynak mı (kaçıncı), rakip kaynaklar ve klasik Google sıran. Saf kısım: yanıt ayrıştırma, analiz.
 */

export interface AioRef {
  domain: string;
  url: string;
  title: string;
}
export interface ParsedSerp {
  hasAio: boolean;
  aioText: string;
  refs: AioRef[];
  organic: { rank: number; domain: string; url: string }[];
}

const host = (d: string) => d.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");

/** SerpApi Google cevabı (+ ayrı çekildiyse google_ai_overview cevabı) → aynı ParsedSerp. Belge: serpapi.com/ai-overview */
export function parseSerpApi(j: any, overview?: any): ParsedSerp {
  const aio = overview?.ai_overview ?? j?.ai_overview;
  const blocks: any[] = Array.isArray(aio?.text_blocks) ? aio.text_blocks : [];
  const lines = (b: any): string[] => [b?.title, b?.snippet, ...(Array.isArray(b?.list) ? b.list.flatMap(lines) : [])].filter((x) => typeof x === "string" && x.trim());
  const refs: AioRef[] = [];
  const seen = new Set<string>();
  for (const r of Array.isArray(aio?.references) ? aio.references : []) {
    const url = String(r?.link ?? "");
    const domain = host(url || String(r?.source ?? ""));
    if (!domain || seen.has(url || domain)) continue;
    seen.add(url || domain);
    refs.push({ domain, url, title: String(r?.title ?? r?.source ?? "") });
  }
  const organic = (Array.isArray(j?.organic_results) ? j.organic_results : [])
    .map((o: any) => ({ rank: Number(o?.position) || 0, domain: host(String(o?.link ?? "")), url: String(o?.link ?? "") }))
    .filter((o: { rank: number }) => o.rank > 0);
  // Yalnız page_token döndüyse ve ayrı çekilemediyse özet var ama içeriği yok: "var" sayılmaz (yanlış "kaynak değilsin" demesin).
  return { hasAio: blocks.length > 0 || refs.length > 0, aioText: blocks.flatMap(lines).join("\n").trim(), refs, organic };
}

export interface AioResult {
  keyword: string;
  hasAio: boolean;
  /** Markan (ya da alt markan) AI özeti metninde geçiyor mu. */
  mentioned: boolean;
  /** Siten AI özetinde kaçıncı kaynak (1'den başlar); değilse null. */
  ownRef: number | null;
  /** Kaynak gösterilen rakip siteler. */
  rivalRefs: string[];
  refs: AioRef[];
  /** Klasik Google sıran (ilk 20); yoksa null. */
  ownRank: number | null;
  /** Klasik sonuçtaki kendi sayfan (varsa). */
  ownUrl?: string | null;
  checkedAt: string;
}

const fold = (s: string) => ` ${s.toLocaleLowerCase("tr").replace(/['’]/g, " ").replace(/[^\p{L}\p{N}]+/gu, " ")} `;
const sameSite = (d: string, site: string) => {
  const a = host(d);
  const b = host(site);
  return !!b && (a === b || a.endsWith(`.${b}`));
};

export function analyzeSerp(keyword: string, p: ParsedSerp, own: { names: string[]; domain: string }, rivals: { name: string; domain: string }[], now = new Date()): AioResult {
  const text = fold(p.aioText);
  const mentioned = own.names.some((n) => n.trim().length >= 2 && text.includes(fold(n)));
  const idx = p.refs.findIndex((r) => sameSite(r.domain, own.domain));
  const rivalRefs = [...new Set(p.refs.filter((r) => rivals.some((x) => x.domain && sameSite(r.domain, x.domain))).map((r) => r.domain))];
  const ownOrg = p.organic.find((o) => sameSite(o.domain, own.domain));
  return { keyword, hasAio: p.hasAio, mentioned, ownRef: idx >= 0 ? idx + 1 : null, rivalRefs, refs: p.refs.slice(0, 10), ownRank: ownOrg?.rank ?? null, ownUrl: ownOrg?.url ?? null, checkedAt: now.toISOString() };
}

/** Özet: AI özeti çıkan kelime oranı, bunların kaçında kaynaksın / anılıyorsun, en çok kaynak gösterilen siteler. */
export function summarizeAio(rows: AioResult[]) {
  const withAio = rows.filter((r) => r.hasAio);
  const counts = new Map<string, number>();
  for (const r of withAio) for (const d of new Set(r.refs.map((x) => x.domain))) counts.set(d, (counts.get(d) ?? 0) + 1);
  return {
    keywords: rows.length,
    aioShare: rows.length ? withAio.length / rows.length : 0,
    citedShare: withAio.length ? withAio.filter((r) => r.ownRef != null).length / withAio.length : 0,
    mentionedShare: withAio.length ? withAio.filter((r) => r.mentioned).length / withAio.length : 0,
    topSources: [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([domain, count]) => ({ domain, count })),
  };
}

/**
 * Yapılacak iş: AI özeti çıkıyor ama siten kaynak değilse. Rakip kaynaksa yüksek etki; rakip yok ama Google'da ilk 10'daysan
 * sayfanın başına net cevap eklemek kolay kazanım. Diğer durumlarda iş yok (uydurma öneri üretilmez).
 */
export function aioActionItem(r: AioResult): { title: string; why: string; impact: string; effort: string; key: string } | null {
  if (!r.hasAio || r.ownRef != null) return null;
  const key = `aio ${r.keyword}`.slice(0, 200);
  const page = r.ownUrl ? `${r.ownUrl} sayfasının` : null;
  if (r.rivalRefs.length)
    return {
      title: page ? `"${r.keyword}" için ${page} başına soruya net cevap ve SSS ekle` : `"${r.keyword}" sorusuna doğrudan cevap veren bir sayfa yayınla`,
      why: `Google'ın AI özeti bu aramada ${r.rivalRefs.join(", ")} sitesini kaynak gösteriyor, seni göstermiyor.${r.ownRank ? ` Klasik sonuçta ${r.ownRank}. sıradasın.` : ""}`,
      impact: "yüksek",
      effort: page ? "düşük" : "orta",
      key,
    };
  if (page && r.ownRank != null && r.ownRank <= 10)
    return {
      title: `"${r.keyword}" için ${page} başına 40-60 kelimelik net cevap ekle`,
      why: `Google'da ${r.ownRank}. sıradasın ama AI özetinde kaynak gösterilmiyorsun; özet genelde sayfanın başındaki kısa cevabı alıntılar.`,
      impact: "orta",
      effort: "düşük",
      key,
    };
  return null;
}

/** SerpApi ile Google sonucu + AI özeti (token geldiyse ikinci çağrı). Saf: veritabanına dokunmaz, GEO motoru da kullanır. */
export async function fetchSerpApi(keyword: string, c: { iso: string; language: string }, key: string): Promise<ParsedSerp> {
  const get = async (p: Record<string, string>) => {
    const r = await fetch(`https://serpapi.com/search.json?${new URLSearchParams({ ...p, api_key: key })}`, { signal: AbortSignal.timeout(60_000) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.error) throw new Error(`SerpApi: ${j.error ?? `HTTP ${r.status}`}`);
    return j;
  };
  const gl = c.iso.toLowerCase();
  const j = await get({ engine: "google", q: keyword, gl, hl: c.language, num: "20", google_domain: gl === "tr" ? "google.com.tr" : "google.com" });
  const token = j.ai_overview?.page_token;
  const overview = token && !j.ai_overview?.text_blocks ? await get({ engine: "google_ai_overview", page_token: token }).catch(() => undefined) : undefined;
  return parseSerpApi(j, overview);
}

