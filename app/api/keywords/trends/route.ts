import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { readableZodError } from "@/lib/zod-error";
import { rateLimit, retryAfterSeconds } from "@/lib/rate-limit";
import { adsAvailable, adsMonthlyVolumes } from "@/lib/integrations";

const schema = z.object({
  keywords: z.array(z.string().trim().min(2).max(80)).min(1, "En az bir kelime yaz").max(10, "En fazla 10 kelime"),
  lang: z.string().trim().max(5).default("tr"),
  country: z.string().trim().max(4).default("TR"),
});

/** GET → Keyword Planner bağlı mı (Kelime Trendleri için gerekli). */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  return NextResponse.json({ adsAvailable: await adsAvailable(user.id) });
}

/** POST /api/keywords/trends — kelimelerin son 12 ay aylık arama hacmi (Google Keyword Planner, ücretsiz). */
export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  if (!(await adsAvailable(user.id))) return NextResponse.json({ error: "Kelime trendleri için Google Keyword Planner bağlantısı gerekli. Bağlantılar sayfasından Google Ads hesabını bağla.", needsAds: true }, { status: 400 });
  const rl = rateLimit(`kw-trends:${user.id}`, 30, 60 * 60 * 1000);
  if (!rl.allowed) return NextResponse.json({ error: "Çok fazla sorgu, biraz sonra tekrar dene." }, { status: 429, headers: { "Retry-After": String(retryAfterSeconds(rl.resetAt)) } });
  let p;
  try {
    p = schema.parse(await req.json());
  } catch (err) {
    return NextResponse.json({ error: readableZodError(err) }, { status: 400 });
  }
  try {
    return NextResponse.json({ rows: await adsMonthlyVolumes(user.id, p.keywords, p.lang, p.country) });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Trend alınamadı" }, { status: 502 });
  }
}
