/** Rakip kıyaslama: sıra takibinin kaydettiği ilk 10 sonuçtan (ek API çağrısı yok) alan adı bazında görünürlük. Saf, test edilebilir. */
import type { SerpSnap } from "./rank-explain";

export interface KwSerp {
  keyword: string;
  serp: SerpSnap;
}

// Sıraya göre yaklaşık tıklama oranı (kamuya açık CTR çalışmalarının ortalaması, yuvarlanmış).
const CTR = [0, 0.28, 0.15, 0.1, 0.07, 0.05, 0.04, 0.03, 0.025, 0.02, 0.018];
export const ctrAt = (p: number | null) => (p && p >= 1 && p <= 10 ? CTR[p] : 0);

const host = (d: string) => d.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
/** Alt alan adları da sayılır: blog.ornek.com → ornek.com. */
const matches = (d: string, target: string) => d === target || d.endsWith(`.${target}`);

export function positionOf(serp: SerpSnap, domain: string): number | null {
  const t = host(domain);
  const hit = serp.top.filter((r) => matches(host(r.d), t)).sort((a, b) => a.p - b.p)[0];
  return hit ? hit.p : null;
}

export interface DomainStats {
  domain: string;
  name: string;
  own: boolean;
  top3: number;
  top10: number;
  avgPosition: number | null;
  /** CTR ağırlıklı tahmini tıklama payı, bu kelime setinde (0–1). */
  share: number;
}

export function compareCompetitors(rows: KwSerp[], own: { name: string; domain: string }, competitors: { name: string; domain: string }[]) {
  const list = [{ ...own, own: true }, ...competitors.filter((c) => host(c.domain) && host(c.domain) !== host(own.domain)).map((c) => ({ ...c, own: false }))];
  const matrix = rows.map((r) => ({ keyword: r.keyword, ai: r.serp.ai, positions: list.map((d) => positionOf(r.serp, d.domain)) }));
  const totalCtr = rows.reduce((s, r) => s + r.serp.top.reduce((a, x) => a + ctrAt(x.p), 0), 0) || 1;
  const stats: DomainStats[] = list.map((d, i) => {
    const ps = matrix.map((m) => m.positions[i]).filter((p): p is number => p != null);
    return {
      domain: host(d.domain),
      name: d.name,
      own: d.own,
      top3: ps.filter((p) => p <= 3).length,
      top10: ps.length,
      avgPosition: ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : null,
      share: ps.reduce((a, p) => a + ctrAt(p), 0) / totalCtr,
    };
  });
  // Rakip önde: rakiplerden biri ilk 10'da ve senden üstte (ya da sen yoksun).
  const behind = matrix
    .map((m) => {
      const me = m.positions[0];
      const best = m.positions.slice(1).reduce<{ i: number; p: number } | null>((b, p, i) => (p != null && (!b || p < b.p) ? { i: i + 1, p } : b), null);
      return best && (me == null || best.p < me) ? { keyword: m.keyword, me, rival: list[best.i].name, rivalPosition: best.p } : null;
    })
    .filter((x): x is NonNullable<typeof x> => !!x);
  return { domains: stats, matrix, behind, keywords: rows.length };
}

/** Takip edilen kelimelerde en sık çıkan, listede olmayan alan adları: gerçek arama rakiplerin. */
export function discoverRivals(rows: KwSerp[], known: string[], limit = 8) {
  const skip = known.map(host);
  const count = new Map<string, { n: number; best: number }>();
  for (const r of rows) {
    const seen = new Set<string>();
    for (const x of r.serp.top) {
      const d = host(x.d);
      if (!d || seen.has(d) || skip.some((k) => matches(d, k))) continue;
      seen.add(d);
      const c = count.get(d) ?? { n: 0, best: 99 };
      count.set(d, { n: c.n + 1, best: Math.min(c.best, x.p) });
    }
  }
  return [...count.entries()]
    .filter(([, c]) => c.n >= 2)
    .sort((a, b) => b[1].n - a[1].n || a[1].best - b[1].best)
    .slice(0, limit)
    .map(([domain, c]) => ({ domain, keywords: c.n, best: c.best }));
}

export interface DomainChange { domain: string; top3: number; top10: number; avgPosition: number | null }

/** Dönem başına göre değişim, yalnızca iki tarihte de ölçülen aynı kelimelerde (adil karşılaştırma). Ortak kelime yoksa null. */
export function compareChange(latest: (KwSerp & { at: string })[], base: (KwSerp & { at: string })[], own: { name: string; domain: string }, competitors: { name: string; domain: string }[]) {
  const b = new Map(base.map((r) => [r.keyword, r]));
  const common = latest.filter((r) => b.has(r.keyword) && b.get(r.keyword)!.at < r.at);
  if (!common.length) return null;
  const now = compareCompetitors(common, own, competitors).domains;
  const then = compareCompetitors(common.map((r) => b.get(r.keyword)!), own, competitors).domains;
  return {
    keywords: common.length,
    from: common.reduce((m, r) => (b.get(r.keyword)!.at < m ? b.get(r.keyword)!.at : m), common[0].at),
    domains: now.map((x, i): DomainChange => ({
      domain: x.domain,
      top3: x.top3 - then[i].top3,
      top10: x.top10 - then[i].top10,
      // Sıra için eksi iyidir; iki tarihte de ilk 10'da değilse karşılaştırılamaz.
      avgPosition: x.avgPosition != null && then[i].avgPosition != null ? +(x.avgPosition - then[i].avgPosition).toFixed(1) : null,
    })),
  };
}
