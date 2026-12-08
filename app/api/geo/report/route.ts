import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getGeoOpportunities, listActionItems } from "@/lib/db";
import { loadReportData } from "@/lib/geo-report-data";
import { aioReport } from "@/lib/aio-run";
import { summaryKey, type GeoSummary } from "@/lib/geo-summary-write";

/** Rapora giren açık sayfa / site / dış kaynak işleri (otomatik kontrol). */
const siteItemsOf = async (userId: number, domain: string) =>
  (await listActionItems(userId, domain).catch(() => []))
    .filter((x) => x.status === "open" && /^(sayfa|teknik|kaynak|aio) /.test(x.key))
    .slice(0, 12)
    .map((x) => ({ title: x.title, why: x.why, impact: x.impact }));

/** GET /api/geo/report — aktif projenin son GEO testinden kodla rapor, önceki testle fark ve (yazılmışsa) AI özeti. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const d = await loadReportData(user.id);
  if (!d) return NextResponse.json({ report: null });
  const summary = await getGeoOpportunities<GeoSummary>(user.id, d.domain, summaryKey(d.createdAt)).catch(() => null);
  return NextResponse.json({ ...d, summary, siteItems: await siteItemsOf(user.id, d.domain), aio: await aioReport(user.id, d.domain) });
}
