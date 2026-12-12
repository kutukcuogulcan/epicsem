import type { GeoVisibilitySummary, SourceDomainStat, SourceDomainType } from "../types";

type Run = { createdAt: string; country?: string; summaries: GeoVisibilitySummary[]; sourceDistribution: SourceDomainStat[] };
export type Kpi = { visibility: number; shareOfVoice: number; avgPosition: number | null; avgSentiment: number | null };
export interface ReportExtras {
  /** Aynı ülkedeki son testler (eskiden yeniye, en fazla 12): kendi markanın görünürlüğü ve payı. */
  trend: { at: string; visibility: number; shareOfVoice: number }[];
  kpi: Kpi | null;
  /** Bir önceki testin aynı göstergeleri (kartlardaki ↑/↓ için). */
  prevKpi: Kpi | null;
  /** Son testte kaynak gösterilen sitelerin türlere göre dağılımı (atıf sayısı). */
  sourceMix: { type: SourceDomainType; count: number; share: number }[];
}

const clean = (d: string) => d.replace(/^www\./i, "").toLowerCase();
const kpiOf = (r: Run | undefined, domain: string): Kpi | null => {
  const s = r && (r.summaries.find((x) => clean(x.domain || "") === clean(domain)) ?? r.summaries[0]);
  return s ? { visibility: s.visibility, shareOfVoice: s.shareOfVoice, avgPosition: s.avgPosition, avgSentiment: s.avgSentiment } : null;
};

/** Rapordaki test (createdAt) ve ondan öncekiler; başka ülkelerin testleri karışmaz. */
export function reportExtras(runs: Run[], domain: string, createdAt: string, country = "TR"): ReportExtras {
  const same = runs.filter((r) => (r.country ?? "TR") === country && r.createdAt <= createdAt);
  const cur = same.find((r) => r.createdAt === createdAt) ?? same[same.length - 1];
  const before = same.filter((r) => r.createdAt < (cur?.createdAt ?? ""));
  const recent = same.slice(-12);
  const byType = new Map<SourceDomainType, number>();
  for (const d of cur?.sourceDistribution ?? []) byType.set(d.type, (byType.get(d.type) ?? 0) + d.count);
  const total = [...byType.values()].reduce((a, b) => a + b, 0);
  return {
    trend: recent.map((r) => ({ at: r.createdAt, ...(({ visibility, shareOfVoice }) => ({ visibility, shareOfVoice }))(kpiOf(r, domain) ?? { visibility: 0, shareOfVoice: 0 }) })),
    kpi: kpiOf(cur, domain),
    prevKpi: kpiOf(before[before.length - 1], domain),
    sourceMix: [...byType.entries()].filter(([, count]) => count > 0).map(([type, count]) => ({ type, count, share: total ? count / total : 0 })).sort((a, b) => b.count - a.count),
  };
}
