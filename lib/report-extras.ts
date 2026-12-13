import type { GeoVisibilitySummary, SourceDomainStat, SourceDomainType } from "../types";
import { refineStoredType } from "./source-type.ts";

type Run = { createdAt: string; country?: string; summaries: GeoVisibilitySummary[]; sourceDistribution: SourceDomainStat[] };
export type Kpi = { visibility: number; shareOfVoice: number; avgPosition: number | null; avgSentiment: number | null };
export interface ReportExtras {
  /** Aynı ülkedeki son testler (eskiden yeniye, en fazla 12): kendi markanın görünürlüğü ve payı. */
  trend: { at: string; visibility: number; shareOfVoice: number; avgPosition?: number | null; avgSentiment?: number | null }[];
  kpi: Kpi | null;
  /** Bir önceki testin aynı göstergeleri (kartlardaki ↑/↓ için). */
  prevKpi: Kpi | null;
  /** Son testte kaynak gösterilen sitelerin türlere göre dağılımı (atıf sayısı). */
  sourceMix: { type: SourceDomainType; count: number; share: number }[];
  /** Son testte en çok kaynak gösterilen 8 site: atıf sayısı, kaç cevapta geçtiği, tüm atıflar içindeki payı. Eski kayıtlarda yok. */
  topSources?: { domain: string; type: SourceDomainType; count: number; chats: number | null; share: number }[];
  /** Son en fazla 4 testte pay (share of voice): sen + son testte en yüksek paylı 4 rakip. O testte ölçülmeyen marka null. Eski kayıtlarda yok. */
  sov?: { at: string[]; rows: { brand: string; own: boolean; values: (number | null)[] }[] };
}

const clean = (d: string) => d.replace(/^www\./i, "").toLowerCase();
const kpiOf = (r: Run | undefined, domain: string): Kpi | null => {
  const s = r && (r.summaries.find((x) => clean(x.domain || "") === clean(domain)) ?? r.summaries[0]);
  return s ? { visibility: s.visibility, shareOfVoice: s.shareOfVoice, avgPosition: s.avgPosition, avgSentiment: s.avgSentiment } : null;
};

/** Rapordaki test (createdAt) ve ondan öncekiler; başka ülkelerin testleri karışmaz. */
export function reportExtras(runs: Run[], domain: string, createdAt: string, country = "TR", manual: Record<string, SourceDomainType> = {}): ReportExtras {
  const same = runs.filter((r) => (r.country ?? "TR") === country && r.createdAt <= createdAt);
  const cur = same.find((r) => r.createdAt === createdAt) ?? same[same.length - 1];
  const before = same.filter((r) => r.createdAt < (cur?.createdAt ?? ""));
  const recent = same.slice(-12);
  const byType = new Map<SourceDomainType, number>();
  const dist = (cur?.sourceDistribution ?? []).map((d) => ({ ...d, type: manual[clean(d.domain)] ? d.type : refineStoredType(d.domain, d.type) })); // elle verilen tür korunur
  for (const d of dist) byType.set(d.type, (byType.get(d.type) ?? 0) + d.count);
  const total = [...byType.values()].reduce((a, b) => a + b, 0);
  const idOf = (s: GeoVisibilitySummary) => clean(s.domain || "") || s.brand.toLowerCase();
  const last = same.slice(-4);
  const curRows = [...(cur?.summaries ?? [])].sort((a, b) => b.shareOfVoice - a.shareOfVoice);
  const ownId = clean(domain);
  const picked = [...curRows.filter((s) => idOf(s) === ownId), ...curRows.filter((s) => idOf(s) !== ownId).slice(0, 4)];
  return {
    topSources: dist.filter((d) => d.count > 0).sort((a, b) => b.count - a.count).slice(0, 8).map((d) => ({ domain: d.domain, type: d.type, count: d.count, chats: d.chatsCited ?? null, share: total ? d.count / total : 0 })),
    sov: picked.length > 1 ? { at: last.map((r) => r.createdAt), rows: picked.map((p) => ({ brand: p.brand, own: idOf(p) === ownId, values: last.map((r) => r.summaries.find((s) => idOf(s) === idOf(p))?.shareOfVoice ?? null) })) } : undefined,
    trend: recent.map((r) => ({ at: r.createdAt, ...(kpiOf(r, domain) ?? { visibility: 0, shareOfVoice: 0, avgPosition: null, avgSentiment: null }) })),
    kpi: kpiOf(cur, domain),
    prevKpi: kpiOf(before[before.length - 1], domain),
    sourceMix: [...byType.entries()].filter(([, count]) => count > 0).map(([type, count]) => ({ type, count, share: total ? count / total : 0 })).sort((a, b) => b.count - a.count),
  };
}

/** Rakiplerle pay tablosu (Markdown; rapor ve aylık rapor ortak). */
export function sovMarkdown(sov: ReportExtras["sov"]): string[] {
  if (!sov) return [];
  const p = (x: number | null) => (x == null ? "—" : `%${Math.round(x * 100)}`);
  return [``, `## Rakiplerle pay`, ``, `| Marka | ${sov.at.map((a) => new Date(a).toLocaleDateString("tr-TR")).join(" | ")} |`, `|---|${sov.at.map(() => "---|").join("")}`, ...sov.rows.map((r) => `| ${r.brand}${r.own ? " (sen)" : ""} | ${r.values.map(p).join(" | ")} |`)];
}

/** En çok kaynak gösterilen siteler (Markdown; rapor ve aylık rapor ortak). */
export function topSourcesMarkdown(rows: ReportExtras["topSources"], label: Record<string, string>): string[] {
  if (!rows?.length) return [];
  return [``, `## En çok kaynak gösterilen siteler`, ``, `| Site | Tür | Atıf | Cevap | Pay |`, `|---|---|---|---|---|`, ...rows.map((r) => `| ${r.domain} | ${label[r.type] ?? r.type} | ${r.count} | ${r.chats ?? "—"} | %${Math.round(r.share * 100)} |`)];
}
