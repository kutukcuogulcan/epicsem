import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { EngineId } from "@/types";
import { requireUser } from "@/lib/auth";
import { deleteProspectScan, getProspectScan, listProspectScans, listShareLinks, markShareOpensSeen, saveProspectScan, shareOpens } from "@/lib/db";
import { ALL_ENGINES, runPromptAcrossEngines } from "@/lib/geo-engine";
import { configuredEngines, isDemoMode } from "@/lib/geo-providers";
import { COUNTRIES, countryOf } from "@/lib/country";
import { firmReport, parseFirms } from "@/lib/prospect-scan";
import { rateLimit, retryAfterSeconds } from "@/lib/rate-limit";
import { quotaExceededMessage, refundQuota, reserveQuota } from "@/lib/usage-guard";

export const maxDuration = 300;

const MAX_FIRMS = 30;

/** GET — son taramalar; GET ?id= — tarama + firma raporları + firmaların satış linkleri. POST — yeni tarama. DELETE {id}. */
export async function GET(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!id) {
    const opens = await shareOpens(user.id);
    if (opens.opened.some((o) => o.fresh)) await markShareOpensSeen(user.id); // listeyi gördü: üst bardaki bildirim söner
    return NextResponse.json({ scans: await listProspectScans(user.id), opens });
  }
  const scan = await getProspectScan(user.id, id);
  if (!scan) return NextResponse.json({ error: "Tarama bulunamadı" }, { status: 404 });
  const reports = await Promise.all(
    scan.firms.map(async (f) => ({ ...firmReport(scan.runs, scan.firms, f.domain)!, links: await listShareLinks(user.id, f.domain, "satis") })),
  );
  return NextResponse.json({ scan: { ...scan, runs: undefined, engines: [...new Set(scan.runs.map((r) => r.engine))] }, reports });
}

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const b = z
    .object({
      title: z.string().trim().min(2, "Taramaya bir ad ver (ör. İstanbul diş klinikleri)").max(80),
      questions: z.array(z.string().trim().min(8, "Her soru en az 8 karakter olmalı").max(300)).min(1, "En az bir soru yaz").max(5, "En fazla 5 soru"),
      firms: z.string().max(5000),
      country: z.enum(COUNTRIES.map((c) => c.iso) as [string, ...string[]]).default("TR"),
    })
    .safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: b.error.issues[0]?.message ?? "Geçersiz istek" }, { status: 400 });
  const firms = parseFirms(b.data.firms);
  if (firms.length < 2) return NextResponse.json({ error: "En az 2 firma gir (her satıra: Firma adı, alanadi.com)" }, { status: 400 });
  if (firms.length > MAX_FIRMS) return NextResponse.json({ error: `Bir taramada en fazla ${MAX_FIRMS} firma olabilir` }, { status: 400 });
  // Satış raporu müşteriye gider: simüle cevapla rapor üretilmez.
  if (isDemoMode()) return NextResponse.json({ error: "Toplu tarama yalnız gerçek ölçümle çalışır; şu an AI motoru bağlı değil." }, { status: 400 });

  const rl = rateLimit(`prospect:${user.id}`, 10, 60 * 60 * 1000);
  if (!rl.allowed) return NextResponse.json({ error: "Saatte en fazla 10 toplu tarama yapılabilir." }, { status: 429, headers: { "Retry-After": String(retryAfterSeconds(rl.resetAt)) } });

  const engines = configuredEngines(ALL_ENGINES.filter((e) => e !== "meta" && e !== "microsoft" && e !== "google_aio") as EngineId[]);
  const planned = b.data.questions.length * engines.length;
  if (!planned) return NextResponse.json({ error: "Şu an ölçüm yapabilecek AI motoru yok." }, { status: 503 });
  const quota = await reserveQuota(user.id, "engineQueries", planned);
  if (!quota.allowed) {
    // Teşhis (shortcut: neden bulununca kaldır): yayın sırasında yeni misafire 402 "deneme doldu" döndü.
    console.warn("[prospect-scan] 402", { userId: user.id, account: user.email.startsWith("guest-") ? "misafir" : user.email.startsWith("public@") ? "ortak" : "kayıtlı", plan: quota.plan, used: quota.used, limit: quota.limit });
    return NextResponse.json({ error: quotaExceededMessage("engineQueries", quota, planned) }, { status: 402 });
  }

  const country = countryOf(b.data.country);
  let runs;
  try {
    runs = (await Promise.all(b.data.questions.map((q) => runPromptAcrossEngines(q, firms[0], firms.slice(1), engines, "Genel", country)))).flat();
  } catch (e) {
    await refundQuota(user.id, "engineQueries", planned);
    throw e;
  }
  await refundQuota(user.id, "engineQueries", planned - runs.length); // sadece cevap gelen sorgular sayılır
  if (!runs.length) return NextResponse.json({ error: "AI motorları şu an cevap vermiyor; kota düşülmedi. Birkaç dakika sonra tekrar dene." }, { status: 502 });

  const id = await saveProspectScan(user.id, { title: b.data.title, country: country.iso, questions: b.data.questions, firms, runs });
  return NextResponse.json({ id });
}

export async function DELETE(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const b = z.object({ id: z.number().int().positive() }).safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  await deleteProspectScan(user.id, b.data.id);
  return NextResponse.json({ ok: true });
}
