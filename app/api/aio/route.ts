import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { getUserPlan, listAioResults, saveClientSettings } from "@/lib/db";
import { getActiveProject } from "@/lib/project-context";
import { aioKeywordLimit } from "@/lib/plans";
import { rateLimit } from "@/lib/rate-limit";
import { summarizeAio, type AioResult } from "@/lib/aio";
import { aioReady, runAio, suggestAioKeywords } from "@/lib/aio-run";

export const maxDuration = 300;

/** GET → takip edilen kelimeler, son sonuçlar (bir önceki ölçümle), özet ve öneriler. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const p = await getActiveProject(user.id);
  if (!p) return NextResponse.json({ ready: await aioReady(user.id), project: null });
  const [rows, suggestions, plan] = await Promise.all([listAioResults<AioResult>(user.id, p.domain), suggestAioKeywords(user.id, p.domain), getUserPlan(user.id)]);
  const keywords = p.settings?.aioKeywords ?? [];
  const current = rows.filter((r) => keywords.includes(r.keyword));
  return NextResponse.json({
    ready: await aioReady(user.id),
    project: { name: p.name, domain: p.domain },
    keywords,
    limit: aioKeywordLimit(plan),
    rows: current,
    summary: summarizeAio(current.map((r) => r.latest)),
    suggestions: suggestions.filter((s) => !keywords.includes(s)),
  });
}

const putSchema = z.object({ keywords: z.array(z.string().trim().min(2).max(120)).max(1000) });

/** PUT {keywords} → takip edilen kelimeleri kaydet (paket sınırına kadar). */
export async function PUT(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const p = await getActiveProject(user.id);
  if (!p) return NextResponse.json({ error: "Önce bir proje seç." }, { status: 400 });
  const b = putSchema.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Geçersiz kelime listesi" }, { status: 400 });
  const limit = aioKeywordLimit(await getUserPlan(user.id));
  const keywords = [...new Set(b.data.keywords.map((k) => k.toLocaleLowerCase("tr")))];
  if (keywords.length > limit) return NextResponse.json({ error: `Paketinde en fazla ${limit} kelime takip edebilirsin.` }, { status: 400 });
  await saveClientSettings(user.id, p.id, { ...p.settings, aioKeywords: keywords });
  return NextResponse.json({ keywords });
}

/** POST → şimdi ölç (haftalık otomatik ölçümün elle tetiklenmesi). */
export async function POST() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  if (!(await aioReady(user.id))) return NextResponse.json({ error: "Google AI Özeti için Bağlantılar'dan SerpApi anahtarını ekle." }, { status: 503 });
  if (!rateLimit(`aio:${user.id}`, 6, 60 * 60 * 1000).allowed) return NextResponse.json({ error: "Saatte en fazla 6 ölçüm yapılabilir." }, { status: 429 });
  try {
    const r = await runAio(user.id);
    return NextResponse.json({ measured: r.results.length, errors: r.errors, stoppedForQuota: r.stoppedForQuota });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Ölçüm yapılamadı" }, { status: 500 });
  }
}
