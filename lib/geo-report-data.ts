import { getGeoRunForCompare, getLatestGeoRunFull, listGeoRunsForOverview } from "@/lib/db";
import { reportExtras, type ReportExtras } from "@/lib/report-extras";
import { countryOf } from "@/lib/country";
import { diffRuns, type RunDiff } from "@/lib/geo-diff";
import { toCells } from "@/lib/geo-change";
import { getActiveProject } from "@/lib/project-context";
import { buildGeoReport, type GeoReport } from "@/lib/geo-report";

export interface ReportData {
  report: GeoReport;
  brand: string;
  domain: string;
  createdAt: string;
  demo: boolean;
  prevAt: string | null;
  diff: RunDiff | null;
  /** Kaybedilen ilk sorulardan, markanın anılmadığı cevap alıntıları (AI özeti için). */
  excerpts: string[];
  /** Trend, pay/sıra/duygu kartları ve kaynak türleri (kayıtlı test özetlerinden). */
  extras: ReportExtras;
  /** Bu testte cevap vermeyen motorlar (sonuçlara katılmadı). */
  missingEngines: string[];
}

/** Aktif projenin son GEO testi: kodla rapor + önceki testle fark (rakipler/alt markalar proje ayarından). */
export async function loadReportData(userId: number, domain?: string): Promise<ReportData | null> {
  const p = await getActiveProject(userId, domain);
  // Rapor projenin pazarındaki son test (elle başka ülkede yapılan test raporu ele geçirmesin); o ülkede test yoksa son test.
  const iso = p ? countryOf(p.settings.country).iso : undefined;
  const latest = async (d: string) => (await getLatestGeoRunFull(userId, d, iso)) ?? (await getLatestGeoRunFull(userId, d));
  const geo = p ? ((await latest(p.domain)) ?? (await latest(`www.${p.domain}`))) : await getLatestGeoRunFull(userId);
  if (!geo) return null;
  const own = { name: geo.brand.name, domain: geo.brand.domain, aliases: p?.aliases ?? [] };
  const rivals = p?.competitors.length ? p.competitors : geo.competitors;
  const prev = await getGeoRunForCompare(userId, geo.brand.domain, geo.createdAt, geo.runs[0]?.country ?? "TR");
  const diff = prev ? diffRuns(toCells(prev.runs, own, rivals), toCells(geo.runs, own, rivals)) : null;
  const report = buildGeoReport(geo.runs, own, rivals);
  const excerpts = report.lost
    .slice(0, 3)
    .map((q) => geo.runs.find((r) => r.promptText === q.question && !r.mentioned)?.responseText ?? "")
    .filter(Boolean)
    .map((t) => t.replace(/\s+/g, " ").slice(0, 300));
  const country = geo.runs[0]?.country ?? "TR";
  const extras = reportExtras(await listGeoRunsForOverview(userId, geo.brand.domain, 365).catch(() => []), geo.brand.domain, geo.createdAt, country, p?.settings.sourceTypes);
  return { report, brand: own.name, domain: geo.brand.domain, createdAt: geo.createdAt, demo: geo.demoMode, prevAt: prev?.createdAt ?? null, diff, excerpts, extras, missingEngines: geo.missingEngines ?? [] };
}
