import { NextRequest, NextResponse, after } from "next/server";
import { crawlSiteBulk } from "@/lib/site-bulk-crawler";
import { getCrawlJob, getUserPlan, saveCrawlJob, saveImportRun, type CrawlJobState } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { rateLimit, retryAfterSeconds } from "@/lib/rate-limit";
import { crawlPageLimit } from "@/lib/plans";
import type { BulkImportResult } from "@/types";
import { syncSiteActions } from "@/lib/seo-actions-sync";

type CrawlJob = CrawlJobState & {
  /** Yalnız kayıt başarısız olduysa: sonuç kaybolmasın, arayüz doğrudan gösterir. */
  result?: BulkImportResult;
};

// Bu süreçte çalışan işler (ilerleme sayacı + kayıt başarısızsa sonuç); asıl durum crawl_jobs tablosunda.
const jobs = new Map<number, CrawlJob>();
// Arka planda en fazla 10 dk; dolarsa o ana kadar taranan sayfalarla "kısmi" kaydedilir.
const BUDGET_MS = 10 * 60 * 1000;
// Çalışan iş 5 sn'de bir canlılık yazar; 60 sn ses gelmezse süreç ölmüştür (çökme, bellek taşması).
const HEARTBEAT_MS = 5_000;
const STALE_MS = 60_000;
const INTERRUPTED = "Sunucu yeniden başladı, tarama yarıda kesildi. Tekrar başlat.";

// Deploy/yeniden başlatmada sunucu SIGTERM alır: taramaları durdur, taranan sayfalar "kısmi" kaydedilsin.
// Next.js kapanırken after() işlerini bekler; Render kapanış için ~30 sn tanır.
// package.json'da `exec next start`: araya giren sh sinyali yutuyordu; exec ile npm SIGTERM'i doğrudan Next'e iletir (denendi).
// Küme globalThis'te: modül yeniden yüklense de dinleyici tek kez eklenir ve aynı kümeyi görür.
const g = globalThis as { __crawlStops?: Set<AbortController> };
const stops = g.__crawlStops ?? new Set<AbortController>();
if (!g.__crawlStops) {
  g.__crawlStops = stops;
  process.once("SIGTERM", () => {
    console.log(`SIGTERM: ${stops.size} site taraması durduruluyor, taranan sayfalar kaydedilecek`);
    for (const c of stops) c.abort();
  });
}

/** Son taramanın durumu; ölü süreçte kalmış "running" işi "yarıda kesildi"ye çevirir. */
async function currentJob(userId: number): Promise<CrawlJob | null> {
  const local = jobs.get(userId);
  const row = await getCrawlJob(userId).catch((e) => (console.error("crawl job read failed:", e), null));
  if (!row) return local ?? null;
  const { heartbeatAgeMs, ...job } = row;
  if (local?.startedAt === job.startedAt) return local;
  if (job.status === "running" && heartbeatAgeMs > STALE_MS) {
    const dead: CrawlJob = { ...job, status: "error", error: INTERRUPTED };
    await saveCrawlJob(userId, dead).catch(() => undefined);
    return dead;
  }
  return job;
}

/** GET /api/import/crawl → { limit, job }: paketteki sayfa sınırı ve son taramanın durumu (ilerleme için). */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  return NextResponse.json({ limit: crawlPageLimit(await getUserPlan(user.id)), job: await currentJob(user.id) });
}

/** POST /api/import/crawl { url, maxPages? } → taramayı arka planda başlatır, hemen { job } döner. */
export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });

  const running = await currentJob(user.id);
  if (running?.status === "running") return NextResponse.json({ job: running });

  const limit = rateLimit(`site-crawl:${user.id}`, 10, 60 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Saatte en fazla 10 site taraması yapılabilir — biraz sonra tekrar dene." },
      { status: 429, headers: { "Retry-After": String(retryAfterSeconds(limit.resetAt)) } }
    );
  }

  const body = await req.json().catch(() => ({}));
  const url = typeof body.url === "string" ? body.url.trim() : "";
  if (!url) return NextResponse.json({ error: "Bir site adresi gir." }, { status: 400 });
  const cap = crawlPageLimit(await getUserPlan(user.id));
  const maxPages = Math.min(cap, Math.max(10, Number(body.maxPages) || cap));

  const job: CrawlJob = { startedAt: Date.now(), url, maxPages, done: 0, status: "running" };
  jobs.set(user.id, job);
  const persist = () => saveCrawlJob(user.id, job).catch((e) => console.error("crawl job save failed:", e));
  await persist();
  const beat = setInterval(persist, HEARTBEAT_MS);
  const stop = new AbortController();
  stops.add(stop);

  const run = crawlSiteBulk(url, maxPages, { budgetMs: BUDGET_MS, onProgress: (n) => (job.done = n), signal: stop.signal })
    .then(async (result) => {
      try {
        job.runId = await saveImportRun(user.id, result);
      } catch (e) {
        console.error("site crawl save failed:", e);
        job.result = result;
      }
      if (!stop.signal.aborted) await syncSiteActions(user.id, result).catch((e) => console.error("site crawl actions failed:", e));
      job.status = "done";
    })
    .catch((err) => {
      job.status = "error";
      job.error = stop.signal.aborted ? INTERRUPTED : err instanceof Error ? err.message : "Tarama başarısız oldu";
    })
    .finally(async () => {
      clearInterval(beat);
      stops.delete(stop);
      await persist();
    });
  after(run);
  return NextResponse.json({ job });
}
