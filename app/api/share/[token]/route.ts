import { NextRequest, NextResponse } from "next/server";
import { getGeoOpportunities, getShareLink, listActionItems } from "@/lib/db";
import { loadReportData } from "@/lib/geo-report-data";
import { aioReport } from "@/lib/aio-run";
import { loadMonthlyData } from "@/lib/monthly-data";
import { summaryKey, type GeoSummary } from "@/lib/geo-summary-write";
import { getClientIp, rateLimit } from "@/lib/rate-limit";

/** GET /api/share/:token — girişsiz, salt okunur rapor (link geçerliyse). AI çağrısı yapmaz; kayıtlı özet varsa ekler. */
export async function GET(req: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  if (!rateLimit(`share-view:${getClientIp(req)}`, 120, 60 * 60 * 1000).allowed) return NextResponse.json({ error: "Çok fazla istek." }, { status: 429 });
  const { token } = await ctx.params;
  const link = await getShareLink(token);
  if (!link) return NextResponse.json({ error: "Bu link geçersiz, süresi dolmuş ya da iptal edilmiş." }, { status: 404 });
  if (link.kind === "aylik") {
    const days = [30, 60, 90].includes(Number(req.nextUrl.searchParams.get("days"))) ? Number(req.nextUrl.searchParams.get("days")) : 30;
    const m = await loadMonthlyData(link.userId, days, link.domain);
    return NextResponse.json({ ...(m ?? { report: null }), kind: "aylik", sharedUntil: link.expiresAt });
  }
  const d = await loadReportData(link.userId, link.domain);
  if (!d) return NextResponse.json({ report: null, sharedUntil: link.expiresAt });
  const summary = await getGeoOpportunities<GeoSummary>(link.userId, d.domain, summaryKey(d.createdAt)).catch(() => null);
  // Cevap alıntıları (excerpts) paylaşılmaz: yalnızca raporun kendisi.
  const { excerpts: _e, ...rest } = d;
  const siteItems = (await listActionItems(link.userId, d.domain).catch(() => []))
    .filter((x) => x.status === "open" && /^(sayfa|teknik|kaynak|aio) /.test(x.key))
    .slice(0, 12)
    .map((x) => ({ title: x.title, why: x.why, impact: x.impact }));
  return NextResponse.json({ ...rest, summary, siteItems, aio: await aioReport(link.userId, d.domain), sharedUntil: link.expiresAt });
}
