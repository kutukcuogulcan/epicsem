/** Sitenin kendi sayfalarının AI cevaplarında kaynak gösterilmesi: son 30 gün / önceki 30 gün, motor bazında. */
export interface OwnCitationRow {
  url: string;
  last30: number;
  prev30: number;
  change: number;
  /** Önceki 30 günde en az 3 alıntı varken %25+ düşüş. */
  losing: boolean;
  engines: string[];
}

type Run = { engine: string; citations?: { url: string; isOwnDomain: boolean }[] };

export function normalizeUrl(u: string): string {
  try {
    const x = new URL(u);
    const path = x.pathname.replace(/\/+$/, "") || "/";
    return `${x.hostname.toLowerCase().replace(/^www\./, "")}${path}`;
  } catch {
    return u.trim().toLowerCase();
  }
}

/** Her AI cevabı bir sayfayı bir kez sayar. Gerçek ölçüm varsa demo koşuları sayılmaz. */
export function ownPageCitations(rows: { createdAt: string; demo: boolean; runs: Run[] }[], now = Date.now()): { pages: OwnCitationRow[]; answers30: number } {
  const real = rows.some((r) => !r.demo);
  const by = new Map<string, { last30: number; prev30: number; engines: Set<string> }>();
  let answers30 = 0;
  for (const r of rows) {
    if (real && r.demo) continue;
    const age = (now - new Date(r.createdAt).getTime()) / 864e5;
    if (age > 60 || age < 0) continue;
    const recent = age <= 30;
    for (const run of r.runs) {
      if (recent) answers30++;
      for (const url of new Set((run.citations ?? []).filter((c) => c.isOwnDomain).map((c) => normalizeUrl(c.url)))) {
        const e = by.get(url) ?? { last30: 0, prev30: 0, engines: new Set<string>() };
        if (recent) {
          e.last30++;
          e.engines.add(run.engine);
        } else e.prev30++;
        by.set(url, e);
      }
    }
  }
  const pages = [...by].map(([url, e]) => ({
    url,
    last30: e.last30,
    prev30: e.prev30,
    change: e.last30 - e.prev30,
    losing: e.prev30 >= 3 && e.last30 <= e.prev30 * 0.75,
    engines: [...e.engines].sort(),
  }));
  pages.sort((a, b) => b.last30 - a.last30 || a.change - b.change);
  return { pages, answers30 };
}
