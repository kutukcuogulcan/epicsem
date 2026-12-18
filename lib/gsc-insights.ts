/** Search Console satırlarından saf hesaplar (test edilebilir): toplamlar, hızlı kazanımlar, yamyamlık, marka payı. */

export interface GscRow {
  keys: string[];
  clicks: number;
  impressions: number;
  ctr?: number;
  position: number;
}

export interface Totals {
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

/** Ortalama sıra gösterim ağırlıklı (Search Console'un kendi hesabı gibi). */
export function totals(rows: GscRow[]): Totals {
  const clicks = rows.reduce((s, r) => s + r.clicks, 0);
  const impressions = rows.reduce((s, r) => s + r.impressions, 0);
  const pos = impressions ? rows.reduce((s, r) => s + r.position * r.impressions, 0) / impressions : 0;
  return { clicks, impressions, ctr: impressions ? clicks / impressions : 0, position: pos };
}

/** 4–20. sırada, çok gösterim alan sorgular: biraz iyileştirmeyle ilk 3'e girip tıklama getirebilir. */
export function quickWins(queryRows: GscRow[], minImpressions = 50, limit = 20) {
  return queryRows
    .filter((r) => r.position >= 4 && r.position <= 20 && r.impressions >= minImpressions)
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, limit)
    .map((r) => ({ query: r.keys[0], clicks: r.clicks, impressions: r.impressions, position: r.position }));
}

/** Aynı sorguda gösterimin en az %20'sini alan 2+ sayfa: sayfalar birbirinin sırasını yiyor olabilir. */
export function cannibalization(queryPageRows: GscRow[], minImpressions = 30, minShare = 0.2, limit = 20) {
  const byQuery = new Map<string, GscRow[]>();
  for (const r of queryPageRows) byQuery.set(r.keys[0], [...(byQuery.get(r.keys[0]) ?? []), r]);
  const out: { query: string; impressions: number; pages: { page: string; impressions: number; clicks: number; position: number }[] }[] = [];
  for (const [query, rows] of byQuery) {
    const total = rows.reduce((s, r) => s + r.impressions, 0);
    if (total < minImpressions) continue;
    const pages = rows.filter((r) => r.impressions / total >= minShare).sort((a, b) => b.impressions - a.impressions);
    if (pages.length >= 2) out.push({ query, impressions: total, pages: pages.map((r) => ({ page: r.keys[1], impressions: r.impressions, clicks: r.clicks, position: r.position })) });
  }
  return out.sort((a, b) => b.impressions - a.impressions).slice(0, limit);
}

const norm = (s: string) => s.toLocaleLowerCase("tr-TR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/[^a-z0-9]/g, "");

/** Search Console mülkünden marka terimi: "sc-domain:ornek-site.com.tr" / "https://www.ornek.com/" → "orneksite" / "ornek". */
export function brandTermFromSite(site: string): string {
  const host = site.replace(/^sc-domain:/, "").replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
  return norm(host.split(".")[0] ?? "");
}

/** Sorgunun boşluksuz hâli marka terimini içeriyorsa markalı sayılır ("ornek site fiyat" de yakalanır). */
export function brandSplit(queryRows: GscRow[], terms: string[]) {
  const t = terms.map(norm).filter((x) => x.length >= 3);
  const brand = queryRows.filter((r) => t.some((x) => norm(r.keys[0]).includes(x)));
  const set = new Set(brand);
  return { brand: totals(brand), nonBrand: totals(queryRows.filter((r) => !set.has(r))) };
}
