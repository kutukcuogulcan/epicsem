import { getBacklinkCache, getLatestGeoRunFull, listActionItems, saveGeoOpportunities, setActionStatus, upsertActionItems } from "@/lib/db";
import { brandsOnPage, earnedActionItem, ownPagesFromRuns, pageActionItems, pageIssues, pageModifiedAt, thirdPartyPages } from "@/lib/page-actions";
import { getActiveProject } from "@/lib/project-context";
import { safeFetch } from "@/lib/safe-fetch";
import { generatePerception } from "@/lib/perception-run";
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
  // Önceki özetlerden kalan, hiç başlanmamış AI işleri yeni özetle geçersiz olur (liste birikmesin); sayfa/teknik işler ve başlananlar kalır.
  const fresh = new Set([...summary.actions.map((x) => actionKey(x.action)), ...(summary.articles ?? []).map((a) => actionKey(`yazı ${a.title}`))]);
  for (const it of await listActionItems(userId, d.domain).catch(() => []))
    if (it.status === "open" && ((!/^(sayfa|teknik|kaynak|aio|site|sira) /.test(it.key) && !fresh.has(it.key)) || /^sayfa \S+\.(pdf|docx?|xlsx?|pptx?)\s/i.test(it.key))) await setActionStatus(userId, it.id, "dismissed", null).catch(() => undefined);
  // Yazı önerileri de iş listesine (başlık anahtar: aynı yazı testten teste tek iş).
  await upsertActionItems(userId, d.domain, (summary.articles ?? []).map((a) => ({ title: `"${a.title}" başlıklı yazı yayınla`, why: `${a.topic ? `${a.topic} konusunda ` : ""}AI'ın seni anmadığı sorulara cevap verir: ${a.questions.join(" · ")}`, impact: "yüksek", effort: "orta", key: actionKey(`yazı ${a.title}`) }))).catch(() => undefined);
  await technicalActions(userId, d.domain, d.brand).catch((e) => console.error("[geo-summary] teknik işler", e instanceof Error ? e.message : e));
  await pageActions(userId, d.domain).catch((e) => console.error("[geo-summary] sayfa işleri", e instanceof Error ? e.message : e));
  // Marka algısı da testten sonra hazır olsun (rakip araçlardaki gibi); özeti bekletmez (sunucu sürekli çalışıyor), başarısızsa sekmedeki buton yine çalışır.
  void generatePerception(userId, d.domain).catch((e) => console.error("[geo-summary] algı", e instanceof Error ? e.message : e));
  return summary;
}

/** Site teknik kontrolü (AI yok): AI Hazırlık sayfasının son sonucu (7 gün), yoksa yeni kontrol. */
async function technicalActions(userId: number, domain: string, brand: string) {
  const host = domain.replace(/^www\./, "");
  const cached = (await getBacklinkCache<DomainReadiness[]>(userId, `ready1:${host}`, 24 * 7))?.data.find((r) => r.own);
  const own = cached ?? (await checkDomain(host, brand, true));
  await upsertActionItems(userId, domain, readinessActions(own.checks, host));
  // Kontrol artık geçiyorsa açık iş kendiliğinden kapanır (eski kontrolden kalan yanlış iş listede durmasın).
  const passed = new Set(own.checks.filter((c) => c.outcome === "pass").map((c) => `teknik ${c.id}`));
  for (const it of await listActionItems(userId, domain))
    if ((it.status === "open" || it.status === "doing") && passed.has(it.key)) await setActionStatus(userId, it.id, "done", null);
}

/** AI'ın son testte baktığı kendi sayfaları (en çok 5) açılır, sayfa bazında eksikler iş olur. AI yok. */
async function pageActions(userId: number, domain: string) {
  const geo = await getLatestGeoRunFull(userId, domain);
  if (!geo) return;
  const pages = ownPagesFromRuns(geo.runs, domain);
  const items = await Promise.all(
    pages.map(async (p) => {
      const r = await safeFetch(p.url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; EpicsemBot/1.0)" } }, { timeoutMs: 15_000, maxBytes: 5_000_000 }).catch(() => null);
      if (!r?.ok || !/html/i.test(r.headers.get("content-type") ?? "html")) return []; // HTML olmayan yanıt (PDF vb.) kontrol edilmez
      const html = await r.text();
      return pageActionItems(p.url, p.count, pageIssues(html, pageModifiedAt(html)));
    })
  );
  await upsertActionItems(userId, domain, items.flat());

  // Dış kaynaklar: AI'ın gösterdiği başkasının sayfasında rakip var, sen yoksan → yazarla iletişim işi.
  const aliases = (await getActiveProject(userId, domain).catch(() => null))?.aliases ?? [];
  const own = [geo.brand.name, ...aliases];
  const rivals = geo.competitors.map((c) => c.name).filter(Boolean);
  const ext = thirdPartyPages(geo.runs, [domain, ...geo.competitors.map((c) => c.domain)]);
  const earned = await Promise.all(
    ext.map(async (p) => {
      const r = await safeFetch(p.url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; EpicsemBot/1.0)" } }, { timeoutMs: 15_000, maxBytes: 5_000_000 }).catch(() => null);
      return r?.ok ? earnedActionItem(p.url, p.count, brandsOnPage(await r.text(), own, rivals)) : null;
    })
  );
  await upsertActionItems(userId, domain, earned.filter((x): x is NonNullable<typeof x> => x != null));
}
