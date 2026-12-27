/**
 * "AI bu sayfayı kaynak gösterir mi?" modeli için eğitim örnekleri. Saf kısım: etiketleme, özellik çıkarma, CSV.
 *
 * Yöntem: motorun web aramasında bulduğu (retrieved) sayfalardan cevabında kaynak gösterdikleri 1, göstermedikleri 0.
 * Aynı kurgu: "Data-Void Exploits in Web-Searching LLMs" (arXiv 2610.30365, retrieved vs cited lojistik regresyon),
 * "What Drives AI Citations?" (arXiv 2610.15033, soru-sayfa eşleşmesi en güçlü sinyal),
 * "Understanding ChatGPT Citations" (arXiv 2610.15382, aday havuzu + XGBoost).
 * Sayfa özellikleri lib/citability.ts kontrollerinden gelir; model bu kontrollerin ağırlığını gerçek atıflardan öğrenir.
 */
import { citInputFromHtml, scoreCitability } from "./citability.ts";

/** Karşılaştırma için URL: şema, www, #, izleme parametreleri ve sondaki / atılır. */
export function normUrl(u: string): string {
  try {
    const x = new URL(u.trim());
    for (const k of [...x.searchParams.keys()]) if (/^(utm_|gclid|fbclid|ref$|srsltid)/i.test(k)) x.searchParams.delete(k);
    const q = x.searchParams.toString();
    return `${x.hostname.replace(/^www\./, "").toLowerCase()}${x.pathname.replace(/\/+$/, "") || ""}${q ? `?${q}` : ""}`;
  } catch {
    return "";
  }
}

/** Bulunan + kaynak gösterilen URL'lerden örnekler: kaynak gösterilen 1, yalnız bulunan 0. Bulunmadan gösterilen de 1 sayılır. */
export function buildSamples(retrieved: string[], cited: string[]): { url: string; cited: boolean }[] {
  const citedSet = new Set(cited.map(normUrl).filter(Boolean));
  const seen = new Map<string, { url: string; cited: boolean }>();
  for (const url of [...cited, ...retrieved]) {
    const k = normUrl(url);
    if (!k || seen.has(k) || !/^https?:\/\//i.test(url)) continue;
    seen.set(k, { url: url.trim().slice(0, 2000), cited: citedSet.has(k) });
  }
  return [...seen.values()];
}

const tokens = (s: string) => new Set(s.toLocaleLowerCase("tr").split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 3));

/** Sorudaki kelimelerin metinde geçme oranı (0–1). */
export function overlap(question: string, text: string): number {
  const q = tokens(question);
  if (!q.size) return 0;
  const t = tokens(text);
  let hit = 0;
  for (const w of q) if (t.has(w) || [...t].some((x) => x.startsWith(w.slice(0, Math.max(4, w.length - 3))))) hit++; // Türkçe ek: kök eşleşmesi
  return Math.round((hit / q.size) * 1000) / 1000;
}

export type Features = Record<string, number>;

/** Sayfa HTML'i + soru → sayısal özellikler. Aynı fonksiyon eğitimde ve tahminde kullanılır. */
export function featuresOf($: any, url: string, question: string): Features {
  const u = new URL(url);
  const title = $("title").first().text().trim();
  const input = citInputFromHtml($, u.hostname);
  const cit = scoreCitability(input, { keyword: question });
  const words = input.text.split(/\s+/).filter(Boolean).length;
  const heads = input.headings.map((h) => h.text).join(" ");
  const f: Features = {
    words,
    log_words: Math.round(Math.log10(words + 1) * 1000) / 1000,
    h2: input.headings.filter((h) => h.level === 2).length,
    h3: input.headings.filter((h) => h.level === 3).length,
    lists: input.lists,
    tables: input.tables,
    external_links: input.externalLinks,
    schema: $('script[type="application/ld+json"]').length,
    faq_schema: /FAQPage/.test($('script[type="application/ld+json"]').text()) ? 1 : 0,
    has_date: $('meta[property="article:modified_time"], meta[property="article:published_time"], time[datetime]').length ? 1 : 0,
    url_depth: u.pathname.split("/").filter(Boolean).length,
    is_home: u.pathname.replace(/\/+$/, "") === "" ? 1 : 0,
    match_title: overlap(question, title),
    match_headings: overlap(question, heads),
    match_text: overlap(question, input.text.slice(0, 20000)),
    citability: cit.score,
  };
  for (const c of cit.checks) f[`cit_${c.key}`] = c.part ?? (c.ok ? 1 : 0);
  return f;
}

const cell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Örnekler → CSV (özellik sütunları birleşik, eksik olan boş). */
export function samplesCsv(rows: { id: number; engine: string; prompt: string; url: string; cited: boolean; createdAt: string; features: Features }[]): string {
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r.features)))].sort();
  const head = ["id", "engine", "prompt", "url", "domain", "created_at", ...keys, "cited"];
  const lines = rows.map((r) => [r.id, r.engine, r.prompt, r.url, normUrl(r.url).split("/")[0], r.createdAt, ...keys.map((k) => r.features[k]), r.cited ? 1 : 0].map(cell).join(","));
  return [head.join(","), ...lines].join("\n") + "\n";
}
