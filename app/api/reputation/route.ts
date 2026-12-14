import { NextRequest, NextResponse } from "next/server";
import type { EngineId } from "@/types";
import { requireUser } from "@/lib/auth";
import { deleteProspectScan, getProspectScan, listProspectScans, listShareLinks, saveProspectScan } from "@/lib/db";
import { ALL_ENGINES, runPromptAcrossEngines } from "@/lib/geo-engine";
import { configuredEngines, isDemoMode } from "@/lib/geo-providers";
import { countryOf } from "@/lib/country";
import { getActiveProject } from "@/lib/project-context";
import { reputationQuestions, reputationReport } from "@/lib/reputation";
import { rateLimit, retryAfterSeconds } from "@/lib/rate-limit";
import { quotaExceededMessage, refundQuota, reserveQuota } from "@/lib/usage-guard";

export const maxDuration = 300;

/** GET — aktif projenin itibar taramaları; GET ?id= — rapor. POST — aktif proje için yeni tarama. DELETE {id}. */
export async function GET(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!id) {
    const p = await getActiveProject(user.id);
    const scans = p ? (await listProspectScans(user.id, "itibar")).filter((s) => s.firms[0]?.domain === p.domain) : [];
    return NextResponse.json({ project: p ? { name: p.name, domain: p.domain } : null, scans: scans.map(({ id, createdAt }) => ({ id, createdAt })) });
  }
  const scan = await getProspectScan(user.id, id);
  if (!scan || scan.kind !== "itibar") return NextResponse.json({ error: "Tarama bulunamadı" }, { status: 404 });
  return NextResponse.json({ brand: scan.firms[0], createdAt: scan.createdAt, report: reputationReport(scan.runs, scan.firms[0]), links: await listShareLinks(user.id, scan.firms[0].domain, "itibar") });
}

export async function POST() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const p = await getActiveProject(user.id);
  if (!p) return NextResponse.json({ error: "Önce bir proje seç" }, { status: 400 });
  if (isDemoMode()) return NextResponse.json({ error: "İtibar taraması yalnız gerçek ölçümle çalışır; şu an AI motoru bağlı değil." }, { status: 400 });
  const rl = rateLimit(`reputation:${user.id}`, 6, 60 * 60 * 1000);
  if (!rl.allowed) return NextResponse.json({ error: "Saatte en fazla 6 itibar taraması yapılabilir." }, { status: 429, headers: { "Retry-After": String(retryAfterSeconds(rl.resetAt)) } });

  const brand = { name: p.name, domain: p.domain, aliases: p.aliases };
  const questions = reputationQuestions(p.name);
  const engines = configuredEngines(ALL_ENGINES.filter((e) => e !== "meta" && e !== "microsoft") as EngineId[]);
  const planned = questions.length * engines.length;
  if (!planned) return NextResponse.json({ error: "Şu an ölçüm yapabilecek AI motoru yok." }, { status: 503 });
  const quota = await reserveQuota(user.id, "engineQueries", planned);
  if (!quota.allowed) return NextResponse.json({ error: quotaExceededMessage("engineQueries", quota, planned) }, { status: 402 });

  const country = countryOf(p.settings?.country);
  let runs;
  try {
    runs = (await Promise.all(questions.map((q) => runPromptAcrossEngines(q, brand, [], engines, "İtibar", country)))).flat();
  } catch (e) {
    await refundQuota(user.id, "engineQueries", planned);
    throw e;
  }
  await refundQuota(user.id, "engineQueries", planned - runs.length);
  if (!runs.length) return NextResponse.json({ error: "AI motorları şu an cevap vermiyor; kota düşülmedi. Birkaç dakika sonra tekrar dene." }, { status: 502 });
  const id = await saveProspectScan(user.id, { kind: "itibar", title: p.name, country: country.iso, questions, firms: [brand], runs });
  return NextResponse.json({ id });
}

export async function DELETE(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const id = Number((await req.json().catch(() => ({}))).id);
  if (!id) return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  await deleteProspectScan(user.id, id);
  return NextResponse.json({ ok: true });
}
