import { NextRequest, NextResponse } from "next/server";
import { crawlSiteBulk } from "@/lib/site-bulk-crawler";
import { getUserPlan, saveImportRun } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { rateLimit, retryAfterSeconds } from "@/lib/rate-limit";
import { crawlPageLimit } from "@/lib/plans";
import type { BulkImportResult } from "@/types";
import { syncSiteActions } from "@/lib/seo-actions-sync";

interface CrawlJob {
  startedAt: number;
  url: string;
  maxPages: number;
  done: number;
  status: "running" | "done" | "error";
  runId?: number | null;
  /** Yalnız kayıt başarısız olduysa: sonuç kaybolmasın, arayüz doğrudan gösterir. */
  result?: BulkImportResult;
  error?: string;
}
// shortcut: iş durumu bellekte (kullanıcı başına son iş); sunucu yeniden başlarsa yarım iş kaybolur, arayüz "yarıda kesildi" der. Birden çok sunucuya geçilirse tabloya taşı.
const jobs = new Map<number, CrawlJob>();
// Arka planda en fazla 10 dk; dolarsa o ana kadar taranan sayfalarla "kısmi" kaydedilir.
const BUDGET_MS = 10 * 60 * 1000;

/** GET /api/import/crawl → { limit, job }: paketteki sayfa sınırı ve son taramanın durumu (ilerleme için). */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  return NextResponse.json({ limit: crawlPageLimit(await getUserPlan(user.id)), job: jobs.get(user.id) ?? null });
}

/** POST /api/import/crawl { url, maxPages? } → taramayı arka planda başlatır, hemen { job } döner. */
export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });

  const running = jobs.get(user.id);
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
  crawlSiteBulk(url, maxPages, { budgetMs: BUDGET_MS, onProgress: (n) => (job.done = n) })
    .then(async (result) => {
      try {
        job.runId = await saveImportRun(user.id, result);
      } catch (e) {
        console.error("site crawl save failed:", e);
        job.result = result;
      }
      await syncSiteActions(user.id, result).catch((e) => console.error("site crawl actions failed:", e));
      job.status = "done";
    })
    .catch((err) => {
      job.status = "error";
      job.error = err instanceof Error ? err.message : "Tarama başarısız oldu";
    });
  return NextResponse.json({ job });
}
