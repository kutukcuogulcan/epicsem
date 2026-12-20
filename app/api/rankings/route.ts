import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { readableZodError } from "@/lib/zod-error";
import { addRankKeywords, deleteRankKeyword, getIntegration, getUserPlan, listRankKeywords, rankHistory, markRankSeen } from "@/lib/db";
import { serpKeyFor } from "@/lib/integrations";
import { rankKeywordLimit, withinCap } from "@/lib/plans";
import { getActiveProject } from "@/lib/project-context";
import { suggestAioKeywords } from "@/lib/aio-run";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const [keywords, history, serpKey, sb, plan] = await Promise.all([listRankKeywords(user.id), rankHistory(user.id), serpKeyFor(user.id), getIntegration(user.id, "serpbear"), getUserPlan(user.id)]);
  await markRankSeen(user.id).catch(() => {}); // sayfa açıldı: üst bardaki "sıran düştü" uyarısı kapanır
  const limit = rankKeywordLimit(plan);
  // Günlük taramayla aynı kural: SerpBear dışındaki en eski `limit` kelime taranır, gerisi sınır dışı.
  const own = keywords.filter((k) => k.source !== "serpbear");
  const inCap = new Set(withinCap(own, () => limit).map((k) => k.id));
  const overCap = own.filter((k) => !inCap.has(k.id)).map((k) => k.id);
  // Öneriler: aktif projenin Google AI Özeti kelimeleri + son GEO testindeki konular (takip edilmeyenler).
  const p = await getActiveProject(user.id).catch(() => null);
  const bare = (d: string) => d.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
  const tracked = new Set(keywords.filter((k) => p && bare(k.domain) === bare(p.domain)).map((k) => k.keyword.toLocaleLowerCase("tr")));
  const suggestions = p
    ? [...new Set([...(p.settings?.aioKeywords ?? []), ...(await suggestAioKeywords(user.id, p.domain).catch(() => []))].map((k) => k.trim().toLocaleLowerCase("tr")))].filter((k) => k && !tracked.has(k)).slice(0, 20)
    : [];
  return NextResponse.json({ keywords, history, limit, overCap, suggestions, suggestFor: p ? bare(p.domain) : null, serpAvailable: !!serpKey, serpbearAvailable: !!(sb?.config.baseUrl && sb.secrets.apiKey) });
}

const addSchema = z.object({
  domain: z.string().trim().min(3).max(200).transform((d) => d.replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/.*$/, "").toLowerCase()),
  keywords: z.array(z.string().trim().min(2).max(120)).min(1).max(100),
  gl: z.string().trim().max(4).default("tr"),
});

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  let p;
  try {
    p = addSchema.parse(await req.json());
  } catch (err) {
    return NextResponse.json({ error: readableZodError(err) }, { status: 400 });
  }
  // SerpBear'dan gelenler kendi sunucusunda taranır, pakete sayılmaz.
  const [existing, plan] = await Promise.all([listRankKeywords(user.id), getUserPlan(user.id)]);
  const used = existing.filter((k) => k.source !== "serpbear").length;
  const limit = rankKeywordLimit(plan);
  const have = new Set(existing.filter((k) => k.domain === p.domain && k.gl === p.gl.toLowerCase()).map((k) => k.keyword));
  const fresh = Array.from(new Set(p.keywords.map((k) => k.toLocaleLowerCase("tr")))).filter((k) => !have.has(k));
  if (used + fresh.length > limit)
    return NextResponse.json({ error: limit === 0 ? "Deneme süren doldu; kelime eklemek için bir paket seç." : `Paketinde en fazla ${limit.toLocaleString("tr-TR")} kelime takip edilebilir (şu an ${used}). Daha fazlası için paketini yükselt.`, upgrade: true }, { status: 403 });
  const added = await addRankKeywords(user.id, p.domain, fresh, p.gl.toLowerCase());
  return NextResponse.json({ added });
}

export async function DELETE(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const ids: number[] = Array.isArray(body?.ids) ? body.ids.map(Number) : [Number(body?.id)];
  for (const id of ids.filter(Number.isInteger)) await deleteRankKeyword(user.id, id);
  return NextResponse.json({ ok: true });
}
