import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { deleteMapScan, listMapScans, mapSearchesLastDay, markMapSeen, setMapScanWeekly } from "@/lib/db";
import { mapsSearch } from "@/lib/serp";
import { mapKeyInfo as keyInfo, mapMonth, refundMapSearches, reserveMapSearches, runMapScan } from "@/lib/map-run";
import { getActiveProject } from "@/lib/project-context";
import { rateLimit, retryAfterSeconds } from "@/lib/rate-limit";
import { readableZodError } from "@/lib/zod-error";

/** GET → geçmiş taramalar ve kullanım sınırları. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const k = await keyInfo(user.id);
  await markMapSeen(user.id).catch(() => {}); // sayfa açıldı: üst bardaki "harita sıran düştü" uyarısı kapanır
  return NextResponse.json({ available: !!k.key, ownKey: k.own, ...k.limits, usedToday: await mapSearchesLastDay(user.id), month: k.own ? null : await mapMonth(user.id), scans: await listMapScans(user.id) });
}

const findSchema = z.object({ action: z.literal("find"), query: z.string().trim().min(2).max(150) });
const scanSchema = z.object({
  action: z.literal("scan"),
  place: z.object({ name: z.string().trim().min(1).max(200), placeId: z.string().max(200).nullable(), lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180), address: z.string().max(300).nullable() }),
  keyword: z.string().trim().min(2).max(120),
  size: z.union([z.literal(3), z.literal(5), z.literal(7)]),
  radiusKm: z.number().min(0.5).max(25),
  weekly: z.boolean().default(false),
});
const weeklySchema = z.object({ action: z.literal("weekly"), id: z.number().int(), weekly: z.boolean() });
const delSchema = z.object({ action: z.literal("delete"), id: z.number().int() });

/** POST find → işletmeyi bul (1 arama) · scan → ızgara taraması (size² arama) · weekly → haftalık tekrarı aç/kapat · delete → sil. */
export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  let body;
  try {
    body = z.discriminatedUnion("action", [findSchema, scanSchema, delSchema, weeklySchema]).parse(await req.json());
  } catch (err) {
    return NextResponse.json({ error: readableZodError(err) }, { status: 400 });
  }
  if (body.action === "weekly") {
    await setMapScanWeekly(user.id, body.id, body.weekly);
    return NextResponse.json({ ok: true });
  }
  if (body.action === "delete") {
    await deleteMapScan(user.id, body.id);
    return NextResponse.json({ ok: true });
  }
  const k = await keyInfo(user.id);
  if (!k.key) return NextResponse.json({ error: "Harita sıra takibi için SerpApi bağlantısı gerekli (Bağlantılar sayfası).", needsKey: true }, { status: 400 });

  if (body.action === "find") {
    const rl = rateLimit(`map-find:${user.id}`, 20, 3600_000);
    if (!rl.allowed) return NextResponse.json({ error: "Saatlik işletme arama sınırına ulaştın." }, { status: 429, headers: { "Retry-After": String(retryAfterSeconds(rl.resetAt)) } });
    const monthErr = await reserveMapSearches(user.id, k.own, 1);
    if (monthErr) return NextResponse.json({ error: monthErr }, { status: 429 });
    try {
      const results = (await mapsSearch(body.query, { apiKey: k.key })).filter((r) => r.lat != null && r.lng != null).slice(0, 8);
      return NextResponse.json({ results });
    } catch (e) {
      await refundMapSearches(user.id, k.own, 1).catch(() => undefined);
      return NextResponse.json({ error: e instanceof Error ? e.message : "Arama başarısız" }, { status: 502 });
    }
  }

  const rl = rateLimit(`map-scan:${user.id}`, 10, 3600_000);
  if (!rl.allowed) return NextResponse.json({ error: "Saatlik tarama sınırına ulaştın." }, { status: 429, headers: { "Retry-After": String(retryAfterSeconds(rl.resetAt)) } });
  try {
    const { action: _a, ...input } = body;
    // Tarama seçili projeye bağlanır: aylık raporda yalnızca o müşterinin taramaları görünsün.
    const project = await getActiveProject(user.id).catch(() => null);
    return NextResponse.json(await runMapScan(user.id, { ...input, projectDomain: project?.domain ?? null }));
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Tarama başarısız" }, { status: (e as { status?: number }).status ?? 502 });
  }
}
