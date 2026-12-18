import { getGeoOpportunities, listActionItems, listContentDrafts, listGeoRunHistory } from "@/lib/db";
import { actionKey } from "@/lib/action-items";
import { loadReportData } from "@/lib/geo-report-data";
import { buildMonthly } from "@/lib/monthly-report";
import { summaryKey, type GeoSummary } from "@/lib/geo-summary-write";
import { KINDS, sanitizeLayout } from "@/lib/report-layout";
import { loadAiTraffic } from "@/lib/ai-traffic-load";

const norm = (d: string) => d.toLowerCase().replace(/^www\./, "");

/** Aylık müşteri raporunun verisi (AI sorgusu harcamaz; kayıtlı özet varsa ekler). domain yoksa aktif proje. Test yoksa null. */
export async function loadMonthlyData(userId: number, days: number, domain?: string) {
  const d = await loadReportData(userId, domain);
  if (!d) return null;
  const [history, actions, drafts, summary, savedLayout, aiTraffic] = await Promise.all([
    listGeoRunHistory(userId, d.domain, 60),
    listActionItems(userId, d.domain),
    listContentDrafts(userId, 300),
    getGeoOpportunities<GeoSummary>(userId, d.domain, summaryKey(d.createdAt)),
    getGeoOpportunities(userId, d.domain, KINDS.aylik.key).catch(() => null),
    loadAiTraffic(userId, d.domain, days),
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
  return { brand: d.brand, domain: d.domain, days, monthly, latest: { report: d.report, createdAt: d.createdAt, demo: d.demo, missingEngines: d.missingEngines }, summary, extras: d.extras, layout: sanitizeLayout(savedLayout, "aylik"), aiTraffic };
}
