import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getGeoOpportunities } from "@/lib/db";
import { loadReportData } from "@/lib/geo-report-data";
import { summaryKey, type GeoSummary } from "@/lib/geo-summary-write";

/** GET /api/geo/report — aktif projenin son GEO testinden kodla rapor, önceki testle fark ve (yazılmışsa) AI özeti. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const d = await loadReportData(user.id);
  if (!d) return NextResponse.json({ report: null });
  const summary = await getGeoOpportunities<GeoSummary>(user.id, d.domain, summaryKey(d.createdAt)).catch(() => null);
  return NextResponse.json({ ...d, summary });
}
