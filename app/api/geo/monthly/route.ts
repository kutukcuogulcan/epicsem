import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getGeoOpportunities, listActionItems, listContentDrafts, listGeoRunHistory } from "@/lib/db";
import { actionKey } from "@/lib/action-items";
import { loadReportData } from "@/lib/geo-report-data";
import { buildMonthly } from "@/lib/monthly-report";
import { summaryKey, type GeoSummary } from "@/lib/geo-summary-write";

const norm = (d: string) => d.toLowerCase().replace(/^www\./, "");

/** GET /api/geo/monthly?days=30 — aktif projenin aylık müşteri raporu (AI sorgusu harcamaz; kayıtlı özet varsa ekler). */
export async function GET(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const days = Math.min(92, Math.max(7, Number(new URL(req.url).searchParams.get("days")) || 30));
  const d = await loadReportData(user.id);
  if (!d) return NextResponse.json({ report: null });
  const [history, actions, drafts, summary] = await Promise.all([
    listGeoRunHistory(user.id, d.domain, 60),
    listActionItems(user.id, d.domain),
    listContentDrafts(user.id, 300),
    getGeoOpportunities<GeoSummary>(user.id, d.domain, summaryKey(d.createdAt)),
  ]);
  const own = norm(d.domain);
  const latestKeys = new Set((summary?.actions ?? []).map((x) => actionKey(x.action)));
  const monthly = buildMonthly({
    now: new Date().toISOString(),
    days,
    tests: history.map((h) => ({ at: h.createdAt, demo: h.demoMode, visibility: (h.summaries.find((s) => norm(s.domain) === own) ?? h.summaries[0])?.visibility ?? 0 })),
    // Sıradakiler son özetin işleri: her haftanın özeti işleri farklı kelimelerle yazar, eski haftalarınki tekrar gibi görünür.
    actions: summary ? actions.filter((x) => x.status === "done" || x.status === "doing" || latestKeys.has(x.key)) : actions,
    articles: drafts
      .filter((x) => x.site && norm(x.site) === own)
      .map((x) => ({ title: x.article.title, url: x.publishedPostUrl, publishedAt: x.publishState === "published" || x.publishedPostUrl ? (x.publishedAt ?? null) : null })),
  });
  return NextResponse.json({ brand: d.brand, domain: d.domain, days, monthly, latest: { report: d.report, createdAt: d.createdAt, demo: d.demo }, summary });
}
