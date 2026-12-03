import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getGeoOpportunities } from "@/lib/db";
import { QuotaError } from "@/lib/ai-small";
import { rateLimit } from "@/lib/rate-limit";
import type { PerceptionAi } from "@/lib/perception-ai";
import { generatePerception, latestForPerception, perceptionKey } from "@/lib/perception-run";

export const maxDuration = 120;

/** GET — son test için kayıtlı AI algı analizi (yoksa null). POST — üret ve kaydet (test başına bir kez; testten sonra özetle birlikte kendiliğinden de üretilir). */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const l = await latestForPerception(user.id);
  if (!l) return NextResponse.json({ perception: null });
  return NextResponse.json({ perception: await getGeoOpportunities<PerceptionAi>(user.id, l.geo.brand.domain, perceptionKey(l.geo.createdAt)), createdAt: l.geo.createdAt });
}

export async function POST() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  if (!rateLimit(`perception-ai:${user.id}`, 10, 60 * 60 * 1000).allowed) return NextResponse.json({ error: "Saatte en fazla 10 analiz yapılabilir." }, { status: 429 });
  try {
    const perception = await generatePerception(user.id);
    if (!perception) return NextResponse.json({ error: "Önce bir GEO testi çalıştır; takip edilen markalar cevaplarda geçmeli." }, { status: 400 });
    return NextResponse.json({ perception });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Analiz yapılamadı" }, { status: e instanceof QuotaError ? 402 : 500 });
  }
}
