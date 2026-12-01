import { getBacklinkCache, saveGeoOpportunities, upsertActionItems } from "@/lib/db";
import { actionKey, readinessActions } from "@/lib/action-items";
import { checkDomain } from "@/lib/agent-readiness";
import type { DomainReadiness } from "@/lib/agent-readiness-types";
import type { ReportData } from "@/lib/geo-report-data";
import { parseSummary, summaryFacts, summaryPrompt, type GeoSummary } from "@/lib/geo-summary";
import { runSmallAiJson } from "@/lib/ai-small";

export type { GeoSummary };
export const summaryKey = (at: string) => `summary:${at}`;

/** AI özetini yazar (1 AI sorgusu), test için kaydeder ve öncelikli işleri takip listesine ekler. */
export async function writeSummary(userId: number, d: ReportData): Promise<GeoSummary | null> {
  const summary = parseSummary(await runSmallAiJson(userId, summaryPrompt(summaryFacts(d.brand, d.report, d.diff, d.excerpts))));
  if (!summary) return null;
  await saveGeoOpportunities(userId, d.domain, summaryKey(d.createdAt), summary);
  await upsertActionItems(userId, d.domain, summary.actions.map((x) => ({ title: x.action, why: x.why, impact: x.impact, effort: x.effort, key: actionKey(x.action) }))).catch((e) => console.error("[geo-summary] işler kaydedilemedi", e));
  await technicalActions(userId, d.domain, d.brand).catch((e) => console.error("[geo-summary] teknik işler", e instanceof Error ? e.message : e));
  return summary;
}

/** Site teknik kontrolü (AI yok): AI Hazırlık sayfasının son sonucu (7 gün), yoksa yeni kontrol. */
async function technicalActions(userId: number, domain: string, brand: string) {
  const host = domain.replace(/^www\./, "");
  const cached = (await getBacklinkCache<DomainReadiness[]>(userId, `ready1:${host}`, 24 * 7))?.data.find((r) => r.own);
  const own = cached ?? (await checkDomain(host, brand, true));
  await upsertActionItems(userId, domain, readinessActions(own.checks, host));
}
