import { getGeoOpportunities, latestRankSerps, mapScansForDomain, rankSerpsAt, listActionItems, listContentDrafts, listGeoRunHistory } from "@/lib/db";
import { getActiveProject } from "@/lib/project-context";
import { compareChange, compareCompetitors, type DomainChange, type DomainStats } from "@/lib/competitor-compare";
import { mapReportRows } from "@/lib/map-grid";
import { actionKey } from "@/lib/action-items";
import { loadReportData } from "@/lib/geo-report-data";
import { buildMonthly } from "@/lib/monthly-report";
import { summaryKey, type GeoSummary } from "@/lib/geo-summary-write";
import { KINDS, newBlocks, sanitizeLayout } from "@/lib/report-layout";
import { loadAiTraffic } from "@/lib/ai-traffic-load";

const norm = (d: string) => d.toLowerCase().replace(/^www\./, "");

export interface MonthlyGoogle { keywords: number; checkedAt: string | null; domains: DomainStats[]; behind: { keyword: string; me: number | null; rival: string; rivalPosition: number }[]; change: { keywords: number; from: string; domains: DomainChange[] } | null }

/** Sıra Takibi'nin son Google ilk 10'larından sen ve proje rakipleri (ek arama yok). Kelime yoksa null. */
async function loadGoogle(userId: number, domain: string, days: number): Promise<MonthlyGoogle | null> {
  const [rows, base, project] = await Promise.all([latestRankSerps(userId, domain), rankSerpsAt(userId, domain, new Date(Date.now() - days * 864e5).toISOString()), getActiveProject(userId, domain)]);
  if (!rows.length) return null;
  const own = { name: project?.name ?? domain, domain };
  const comps = project?.competitors ?? [];
  const c = compareCompetitors(rows, own, comps);
  return { keywords: c.keywords, checkedAt: rows.reduce<string | null>((m, r) => (!m || r.at > m ? r.at : m), null), domains: c.domains, behind: c.behind.slice(0, 5), change: compareChange(rows, base, own, comps) };
}

/** Aylık müşteri raporunun verisi (AI sorgusu harcamaz; kayıtlı özet varsa ekler). domain yoksa aktif proje. Test yoksa null. */
export async function loadMonthlyData(userId: number, days: number, domain?: string) {
  const d = await loadReportData(userId, domain);
  if (!d) return null;
  const [history, actions, drafts, summary, savedLayout, aiTraffic, google, mapScans, known] = await Promise.all([
    listGeoRunHistory(userId, d.domain, 60),
    listActionItems(userId, d.domain),
    listContentDrafts(userId, 300),
    getGeoOpportunities<GeoSummary>(userId, d.domain, summaryKey(d.createdAt)),
    getGeoOpportunities(userId, d.domain, KINDS.aylik.key).catch(() => null),
    loadAiTraffic(userId, d.domain, days),
    loadGoogle(userId, d.domain, days).catch(() => null),
    mapScansForDomain(userId, d.domain).catch(() => []),
    getGeoOpportunities(userId, d.domain, `${KINDS.aylik.key}:known`).catch(() => null),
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
  return { brand: d.brand, domain: d.domain, days, monthly, latest: { report: d.report, createdAt: d.createdAt, demo: d.demo, missingEngines: d.missingEngines }, summary, extras: d.extras, layout: sanitizeLayout(savedLayout, "aylik"), newBlocks: savedLayout ? newBlocks(sanitizeLayout(savedLayout, "aylik"), "aylik", known) : [], aiTraffic, google, maps: mapReportRows(mapScans, new Date(Date.now() - days * 864e5).toISOString()) };
}
