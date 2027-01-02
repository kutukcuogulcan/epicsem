import { NextRequest, NextResponse } from "next/server";
import { isCronRequest, requireUser } from "@/lib/auth";
import { rateLimit, retryAfterSeconds } from "@/lib/rate-limit";
import { getLatestGeoRunFull, getUserPlan, listDueImpactTracks, listDueSiteCrawls, saveImportRun, markImpactAttempt, listCmsConnections, listDueApprovedDrafts, markDraftAutoSent, listDueMonitorSchedules, markMonitorRun, updateImpactTrack, listDueMapScans, setMapScanWeekly, skipExpiredUsers } from "@/lib/db";
import { runMapScan } from "@/lib/map-run";
import { getActiveProject } from "@/lib/project-context";
import { measureImpact } from "@/lib/impact";
import { rootHost } from "@/lib/backlinks";
import { executeGeoRun } from "@/lib/geo-run";
import { configuredEngines } from "@/lib/geo-providers";
import { loadReportData } from "@/lib/geo-report-data";
import { writeSummary } from "@/lib/geo-summary-write";
import { aioReady, runAio } from "@/lib/aio-run";
import { aioKeywordLimit, crawlPageLimit } from "@/lib/plans";
import { syncSiteActions } from "@/lib/seo-actions-sync";
import { parsePromptLine } from "@/lib/prompt-line";
import { crawlSiteBulk } from "@/lib/site-bulk-crawler";
import type { EngineId } from "@/types";
import { reputationScansFor, runReputationScan } from "@/lib/reputation-run";
import { publishDraftToConnection } from "@/lib/publish-draft";

export const maxDuration = 300;

/** Bir markanın son testindeki prompt/motor/rakip setiyle testi yeniden çalıştırır. */
async function rerun(userId: number, domain: string, fixed?: { text: string; topic: string }[] | null) {
  const last = await getLatestGeoRunFull(userId, domain);
  if (!last || !last.runs.length) throw new Error("Bu marka için tekrar çalıştırılacak bir test yok — önce GEO testini bir kez çalıştır.");
  const seen = new Set<string>();
  // Otomatik izlemede sabit soru seti (schedule.prompts); yoksa son testin bütün soruları.
  // Eski kayıtlarda konu sorunun içinde kalmış olabilir ("Konu: soru", konu "Genel"): konuyu çıkar, metne dokunma (trend aynı soruyla sürsün).
  const withTopic = (text: string, topic?: string) => ({ text, topic: topic && topic !== "Genel" ? topic : parsePromptLine(text).topic });
  let prompts: { text: string; topic: string }[] = fixed?.length ? fixed.map((p) => withTopic(p.text, p.topic)) : [];
  if (!prompts.length)
    for (const r of last.runs) {
      if (seen.has(r.promptText)) continue;
      seen.add(r.promptText);
      prompts.push(withTopic(r.promptText, r.topic));
    }
  // Son testin motorları + sonradan anahtarı eklenen motorlar (yoksa yeni bağlanan motor otomatik testlere hiç girmez).
  const engines = [...new Set([...last.runs.map((r) => r.engine as EngineId), ...configuredEngines(["openai", "anthropic", "google", "perplexity"])])];
  // Projenin güncel rakipleri ve alt markaları (son testten sonra eklenmiş olabilir) kullanılır.
  const proj = await getActiveProject(userId, domain).catch(() => null);
  const brand = { ...last.brand, aliases: proj?.aliases ?? [] };
  const competitors = proj?.competitors.length ? proj.competitors : last.competitors;
  const res = await executeGeoRun(userId, { brand, competitors, prompts: prompts.slice(0, aioKeywordLimit(await getUserPlan(userId))), engines }); // paketteki soru sayısı
  return { domain, prompts: prompts.length, engines: engines.length, demoMode: res.demoMode };
}

// Erişilemeyen siteler 24 saat atlanır: kuyruğun başını tıkamasınlar.
const crawlFailedAt = new Map<string, number>();

// Aynı anda tek tarama: önceki tarama sürerken gelen cron yeni tarama başlatmaz.
let sweeping = false;

/** Sırası gelen tüm monitörler + etki ölçümleri. Uzun sürer (büyük soru setinde dakikalar), bu yüzden istekten bağımsız çalışır. */
async function sweep(allDue: Awaited<ReturnType<typeof listDueMonitorSchedules>>) {
  // Deneme süresi dolanların işleri atlanır (her taramada "deneme doldu" hatası ve boşa sorgu olmasın); işaretlenmez, paket alınca sıradaki cron'da çalışır.
  const active = skipExpiredUsers();
  const due = await active(allDue);
  const results = [];
  for (const s of due) {
    try {
      results.push({ ok: true, ...(await rerun(s.userId, s.brandDomain, s.prompts)) });
      await markMonitorRun(s.userId, s.brandDomain, null);
      // Rapor açıldığında "ne değişti, ne yapmalı" hazır olsun: haftalık test başına 1 AI sorgusu. Hata testi bozmaz.
      const d = await loadReportData(s.userId, s.brandDomain).catch(() => null);
      if (d && !d.demo) await writeSummary(s.userId, d).catch((e) => console.error(`[brand-monitors/run] özet ${s.brandDomain}:`, e instanceof Error ? e.message : e));
      // Haftalık itibar: kullanıcı bu marka için itibar taramasını bir kez başlattıysa (isteğe bağlı), 7 günde bir yenilenir.
      const rep = (await reputationScansFor(s.userId, s.brandDomain).catch(() => []))[0];
      if (rep && Date.now() - new Date(rep.createdAt).getTime() > 7 * 864e5) {
        const proj = await getActiveProject(s.userId, s.brandDomain).catch(() => null);
        if (proj) await runReputationScan(s.userId, proj).catch((e) => console.error(`[brand-monitors/run] itibar ${s.brandDomain}:`, e instanceof Error ? e.message : e));
      }
      // Google AI Özeti kelimeleri de haftalık ölçülsün (kelime yoksa runAio boş döner).
      if (await aioReady(s.userId)) await runAio(s.userId, s.brandDomain).catch((e) => console.error(`[brand-monitors/run] aio ${s.brandDomain}:`, e instanceof Error ? e.message : e));
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Çalıştırılamadı";
      console.error(`[brand-monitors/run] ${s.brandDomain}:`, msg);
      await markMonitorRun(s.userId, s.brandDomain, msg);
      results.push({ ok: false, domain: s.brandDomain, error: msg });
    }
  }
  // Etki ölçümleri: işi tamamlanmış takipleri 3 gün arayla en fazla 3 kez yeniden ölç.
  const impacts = [];
  for (const t of (await active(await listDueImpactTracks().catch(() => []))).slice(0, 10)) {
    await markImpactAttempt(t.id).catch(() => {}); // hata da olsa sıranın sonuna geçsin
    try {
      const p = await getActiveProject(t.userId, t.domain);
      if (!p) continue;
      const check = await measureImpact(t.userId, {
        prompts: t.prompts,
        engines: t.engines,
        brand: { name: p.name || t.domain.split(".")[0], domain: t.domain },
        competitors: (p.competitors ?? []).slice(0, 5).map((c) => ({ name: c.name, domain: rootHost(c.domain) })),
      });
      await updateImpactTrack(t.userId, t.id, { checks: [...t.checks, check].slice(-6) });
      impacts.push({ ok: true, id: t.id });
    } catch (e) {
      console.error(`[brand-monitors/run] impact ${t.id}:`, e instanceof Error ? e.message : e);
      impacts.push({ ok: false, id: t.id });
    }
  }
  // Site denetimi haftada bir kendiliğinden yenilensin: "Tekrar çıktı" ve karşılaştırma elle tarama beklemesin. AI harcamaz.
  let crawls = 0;
  const due3 = (await active(await listDueSiteCrawls(20).catch(() => []))).filter((c) => (crawlFailedAt.get(c.host) ?? 0) < Date.now() - 864e5).slice(0, 3);
  for (const c of due3) {
    try {
      const crawled = await crawlSiteBulk(c.host, Math.min(c.pages, crawlPageLimit(await getUserPlan(c.userId))));
      await saveImportRun(c.userId, crawled);
      await syncSiteActions(c.userId, crawled).catch((e) => console.error("[brand-monitors/run] site işleri", e instanceof Error ? e.message : e));
      crawls++;
    } catch (e) {
      crawlFailedAt.set(c.host, Date.now()); // shortcut: bellekte; sunucu yeniden başlarsa erişilemeyen site bir kez daha denenir
      console.error(`[brand-monitors/run] site taraması ${c.host}:`, e instanceof Error ? e.message : e);
    }
  }
  // Takvim: onaylı ve günü gelen yazı, sitesine bağlı CMS varsa orada TASLAK olarak hazırlanır (canlıya çıkmaz). AI harcamaz.
  let sent = 0;
  for (const { userId, draft } of await active(await listDueApprovedDrafts().catch(() => []))) {
    const conn = (await listCmsConnections(userId).catch(() => [])).find((c) => rootHost(c.siteUrl) === rootHost(draft.site ?? ""));
    if (!conn) continue; // eşleşen site yoksa tahmin edilmez; yazı takvimde bekler
    await publishDraftToConnection(userId, draft, conn.id, "draft")
      .then(async () => {
        sent++;
        await markDraftAutoSent(userId, draft.id).catch(() => {});
      })
      .catch((e) => console.error(`[brand-monitors/run] takvim yazısı ${draft.id}:`, e instanceof Error ? e.message : e));
  }
  // Harita sıra takibi: haftalık işaretli taramalar 7 günde bir aynı ayarla tekrarlanır (SerpApi, kullanıcının aylık/günlük hakkı içinde).
  let maps = 0;
  let tries = 0;
  for (const m of await active(await listDueMapScans(20).catch(() => []))) {
    if (tries >= 3) break;
    await runMapScan(m.userId, { place: m.place, keyword: m.keyword, size: m.size, radiusKm: m.radiusKm, weekly: true, projectDomain: m.projectDomain })
      .then(() => { maps++; tries++; })
      .catch(async (e) => {
        // Hak doldu (429): arama harcanmadı; sıradaki kullanıcının taramasına yer kalsın.
        if ((e as { status?: number }).status !== 429) tries++;
        // Kalıcı hata (anahtar yok, ızgara artık izinli değil): haftalık takip kapanır, sırayı tıkamaz. Geçici hatada sonraki cron'da tekrar dener.
        if ((e as { status?: number }).status === 400) await setMapScanWeekly(m.userId, m.id, false).catch(() => {});
        console.error(`[brand-monitors/run] harita taraması ${m.id}:`, e instanceof Error ? e.message : e);
      });
  }
  console.log(`[brand-monitors/run] tarama bitti: ${due.length} monitör (${allDue.length - due.length} deneme süresi dolduğu için atlandı), ${results.filter((r) => !r.ok).length} hata, ${impacts.length} etki ölçümü, ${crawls} site taraması, ${sent} takvim yazısı sitede taslak, ${maps} harita taraması`);
}

/**
 * POST /api/brand-monitors/run
 *  - GitHub Actions cron (x-cron-secret): sırası gelen monitörleri arka planda çalıştırmaya başlar, hemen döner.
 *  - Oturumlu kullanıcı { domain }: "Şimdi çalıştır".
 */
export async function POST(req: NextRequest) {
  const isCron = isCronRequest(req);
  if (isCron) {
    // shortcut: tarama sunucu belleğinde arka planda; sunucu yeniden başlarsa yarım kalan monitör bir sonraki cron'da tekrar sıraya girer.
    if (sweeping) return NextResponse.json({ started: false, running: true });
    const due = await listDueMonitorSchedules();
    sweeping = true;
    void sweep(due)
      .catch((e) => console.error("[brand-monitors/run] tarama:", e))
      .finally(() => (sweeping = false));
    return NextResponse.json({ started: true, checked: due.length });
  }

  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const lim = rateLimit(`monitor-run:${user.id}`, 10, 60 * 60 * 1000);
  if (!lim.allowed) return NextResponse.json({ error: "Saatte en fazla 10 monitör çalıştırılabilir." }, { status: 429, headers: { "Retry-After": String(retryAfterSeconds(lim.resetAt)) } });
  const b = await req.json().catch(() => ({}));
  const domain = String(b.domain ?? "").toLowerCase().trim();
  if (!domain) return NextResponse.json({ error: "Marka alan adı gerekli." }, { status: 400 });
  try {
    return NextResponse.json(await rerun(user.id, domain));
  } catch (e) {
    const status = (e as { status?: number }).status ?? 400;
    return NextResponse.json({ error: e instanceof Error ? e.message : "Çalıştırılamadı" }, { status });
  }
}
