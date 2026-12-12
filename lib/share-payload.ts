import { getGeoOpportunities, listActionItems } from "@/lib/db";
import { loadReportData } from "@/lib/geo-report-data";
import { aioReport } from "@/lib/aio-run";
import { loadMonthlyData } from "@/lib/monthly-data";
import { summaryKey, type GeoSummary } from "@/lib/geo-summary-write";
import { LAYOUT_KEY, sanitizeLayout } from "@/lib/report-layout";

export const MONTHLY_DAYS = [30, 60, 90] as const;

/** Paylaşılan raporun verisi (girişsiz görünüm). AI çağrısı yapmaz; cevap alıntıları (excerpts) paylaşılmaz. */
export async function buildSharePayload(link: { userId: number; domain: string; kind: string }, days = 30): Promise<Record<string, unknown>> {
  if (link.kind === "aylik") return { ...((await loadMonthlyData(link.userId, days, link.domain)) ?? { report: null }), kind: "aylik" };
  const d = await loadReportData(link.userId, link.domain);
  if (!d) return { report: null };
  const summary = await getGeoOpportunities<GeoSummary>(link.userId, d.domain, summaryKey(d.createdAt)).catch(() => null);
  const { excerpts: _e, ...rest } = d;
  const siteItems = (await listActionItems(link.userId, d.domain).catch(() => []))
    .filter((x) => x.status === "open" && /^(sayfa|teknik|kaynak|aio) /.test(x.key))
    .slice(0, 12)
    .map((x) => ({ title: x.title, why: x.why, impact: x.impact }));
  const layout = sanitizeLayout(await getGeoOpportunities(link.userId, d.domain, LAYOUT_KEY).catch(() => null));
  return { ...rest, summary, siteItems, aio: await aioReport(link.userId, d.domain), layout };
}

/** Sabit sürüm: aylıkta seçilebilen her dönem ayrı saklanır ("30"/"60"/"90"), son test raporunda tek anahtar ("0"). */
export async function buildShareSnapshot(link: { userId: number; domain: string; kind: string }): Promise<Record<string, unknown>> {
  if (link.kind !== "aylik") return { "0": await buildSharePayload(link) };
  const out: Record<string, unknown> = {};
  for (const d of MONTHLY_DAYS) out[String(d)] = await buildSharePayload(link, d);
  return out;
}
