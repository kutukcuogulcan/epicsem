/** Ücretsiz sıra bulucu: girdi temizleme ve sonuç listesinde alan adını bulma (saf; test: scripts/check-free-rank.mjs). */

export const normDomain = (v: string) =>
  v.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/[/?#].*$/, "");

export const validDomain = (d: string) => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d) && d.length <= 100;

export interface RankRow {
  rank: number;
  domain: string;
  url: string;
}

/** İlk eşleşen organik sonuç; alt alan adları (blog.site.com) da sayılır. */
export function findRank(rows: RankRow[], domain: string): RankRow | null {
  const d = normDomain(domain);
  return rows.find((r) => { const h = normDomain(r.domain || r.url); return h === d || h.endsWith(`.${d}`); }) ?? null;
}
