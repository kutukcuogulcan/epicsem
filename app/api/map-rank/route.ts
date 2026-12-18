import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { deleteMapScan, getIntegration, listMapScans, mapSearchesLastDay, saveMapScan } from "@/lib/db";
import { mapsSearch } from "@/lib/serp";
import { findRank, gridPoints, type GridCell } from "@/lib/map-grid";
import { rateLimit, retryAfterSeconds } from "@/lib/rate-limit";
import { readableZodError } from "@/lib/zod-error";

// Paylaşılan (Epicsem'in) SerpApi anahtarıyla küçük ızgara ve günlük sınır; kendi anahtarını bağlayan büyük ızgara kullanır.
const LIMITS = { shared: { maxSize: 3, perDay: 27 }, own: { maxSize: 7, perDay: 300 } };

async function keyInfo(userId: number) {
  const own = (await getIntegration(userId, "serpapi").catch(() => null))?.secrets.apiKey || null;
  const key = own || process.env.SERPAPI_API_KEY || null;
  return { key, own: !!own, limits: own ? LIMITS.own : LIMITS.shared };
}

/** GET → geçmiş taramalar ve kullanım sınırları. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const k = await keyInfo(user.id);
  return NextResponse.json({ available: !!k.key, ownKey: k.own, ...k.limits, usedToday: await mapSearchesLastDay(user.id), scans: await listMapScans(user.id) });
}

const findSchema = z.object({ action: z.literal("find"), query: z.string().trim().min(2).max(150) });
const scanSchema = z.object({
  action: z.literal("scan"),
  place: z.object({ name: z.string().trim().min(1).max(200), placeId: z.string().max(200).nullable(), lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180), address: z.string().max(300).nullable() }),
  keyword: z.string().trim().min(2).max(120),
  size: z.union([z.literal(3), z.literal(5), z.literal(7)]),
  radiusKm: z.number().min(0.5).max(25),
});
const delSchema = z.object({ action: z.literal("delete"), id: z.number().int() });

/** POST find → işletmeyi bul (1 arama) · scan → ızgara taraması (size² arama) · delete → taramayı sil. */
export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  let body;
  try {
    body = z.discriminatedUnion("action", [findSchema, scanSchema, delSchema]).parse(await req.json());
  } catch (err) {
    return NextResponse.json({ error: readableZodError(err) }, { status: 400 });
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
    try {
      const results = (await mapsSearch(body.query, { apiKey: k.key })).filter((r) => r.lat != null && r.lng != null).slice(0, 8);
      return NextResponse.json({ results });
    } catch (e) {
      return NextResponse.json({ error: e instanceof Error ? e.message : "Arama başarısız" }, { status: 502 });
    }
  }

  const rl = rateLimit(`map-scan:${user.id}`, 10, 3600_000);
  if (!rl.allowed) return NextResponse.json({ error: "Saatlik tarama sınırına ulaştın." }, { status: 429, headers: { "Retry-After": String(retryAfterSeconds(rl.resetAt)) } });
  if (body.size > k.limits.maxSize) return NextResponse.json({ error: `Bu hesapta en fazla ${k.limits.maxSize}×${k.limits.maxSize} ızgara kullanılabilir. Daha büyüğü için kendi SerpApi anahtarını bağla.` }, { status: 400 });
  const cost = body.size * body.size;
  const used = await mapSearchesLastDay(user.id);
  if (used + cost > k.limits.perDay) return NextResponse.json({ error: `Günlük harita arama sınırı: ${k.limits.perDay} (kullanılan ${used}). Yarın tekrar dene ya da kendi SerpApi anahtarını bağla.` }, { status: 429 });

  const zoom = body.radiusKm >= 8 ? 12 : body.radiusKm >= 3 ? 13 : 14;
  const points = gridPoints(body.place.lat, body.place.lng, body.radiusKm, body.size);
  const cells: GridCell[] = [];
  let failed = 0;
  // 5'erli gruplar: SerpApi'yi boğmadan makul sürede biter.
  for (let i = 0; i < points.length; i += 5) {
    await Promise.all(
      points.slice(i, i + 5).map(async (pt) => {
        try {
          const res = await mapsSearch(body.keyword, { lat: pt.lat, lng: pt.lng, zoom, apiKey: k.key });
          cells.push({ ...pt, rank: findRank(res, body.place), top: res.slice(0, 3).map((r) => ({ title: r.title, rating: r.rating })) });
        } catch {
          failed++;
        }
      }),
    );
  }
  // Ölçülemeyen nokta uydurulmaz: yarıdan fazlası başarısızsa kaydetmeden hata ver.
  if (failed > points.length / 2) return NextResponse.json({ error: "Google Haritalar sonuçları alınamadı, biraz sonra tekrar dene." }, { status: 502 });
  cells.sort((a, b) => a.row - b.row || a.col - b.col);
  const scan = { place: body.place, keyword: body.keyword, size: body.size, radiusKm: body.radiusKm, cells };
  const id = await saveMapScan(user.id, scan);
  return NextResponse.json({ id, ...scan, createdAt: new Date().toISOString(), failed });
}
