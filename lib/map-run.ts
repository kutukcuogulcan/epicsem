import { getIntegration, getUsageCount, getUserPlan, incrementUsage, latestMapScanFor, mapSearchesLastDay, saveMapScan, setMapScanWeekly, tryIncrementUsage, type MapPlace, type MapScan } from "@/lib/db";
import { mapSearchesPerMonth } from "@/lib/plans";
import { mapsSearch } from "@/lib/serp";
import { sharedSerpKey } from "@/lib/integrations";
import { findRank, gridPoints, mapDrop, type GridCell } from "@/lib/map-grid";

// Paylaşılan (Epicsem'in) SerpApi anahtarıyla küçük ızgara ve günlük sınır; kendi anahtarını bağlayan büyük ızgara kullanır.
const LIMITS = { shared: { maxSize: 3, perDay: 27 }, own: { maxSize: 7, perDay: 300 } };

export async function mapKeyInfo(userId: number) {
  const own = (await getIntegration(userId, "serpapi").catch(() => null))?.secrets.apiKey || null;
  const key = own || (await sharedSerpKey(userId));
  // Sahip hesabı: en büyük ızgara, günlük sınır yok (harcamayı SerpApi kredisi sınırlar).
  if ((await getUserPlan(userId).catch(() => "")) === "owner") return { key, own: !!own, limits: { maxSize: 7, perDay: 1e9 } };
  return { key, own: !!own, limits: own ? LIMITS.own : LIMITS.shared };
}

/** Ortak anahtarda aylık harita araması hakkı (kendi anahtarını bağlayan günlük sınıra tabi). */
export async function mapMonth(userId: number): Promise<{ used: number; limit: number }> {
  return { used: await getUsageCount(userId, "mapSearches"), limit: mapSearchesPerMonth(await getUserPlan(userId)) };
}

/** n aramayı aylık haktan ayırır; doluysa kullanıcıya gösterilecek mesaj döner. Kendi anahtarında ayırma yok. */
export async function reserveMapSearches(userId: number, own: boolean, n: number): Promise<string | null> {
  if (own) return null;
  const limit = mapSearchesPerMonth(await getUserPlan(userId));
  if ((await tryIncrementUsage(userId, "mapSearches", n, limit)) != null) return null;
  return `Bu ayki harita arama hakkın yetmiyor (${limit} arama; bu işlem ${n} arama). Ayın başında yenilenir; daha fazlası için paketini yükselt ya da kendi SerpApi anahtarını bağla.`;
}
export const refundMapSearches = (userId: number, own: boolean, n: number) => (own || n <= 0 ? Promise.resolve() : incrementUsage(userId, "mapSearches", -n));

class MapRunError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export interface MapScanInput { place: MapPlace; keyword: string; size: number; radiusKm: number; weekly: boolean; projectDomain?: string | null }

/** Izgarayı tarar ve kaydeder (size² arama). Elle tarama ve haftalık cron aynı yoldan geçer; sınırlar ikisinde de geçerli. */
export async function runMapScan(userId: number, input: MapScanInput): Promise<MapScan & { failed: number }> {
  const k = await mapKeyInfo(userId);
  if (!k.key) throw new MapRunError("Harita sıra takibi için SerpApi bağlantısı gerekli (Bağlantılar sayfası).", 400);
  if (input.size > k.limits.maxSize) throw new MapRunError(`Bu hesapta en fazla ${k.limits.maxSize}×${k.limits.maxSize} ızgara kullanılabilir. Daha büyüğü için kendi SerpApi anahtarını bağla.`, 400);
  const used = await mapSearchesLastDay(userId);
  if (used + input.size * input.size > k.limits.perDay) throw new MapRunError(`Günlük harita arama sınırı: ${k.limits.perDay} (kullanılan ${used}). Yarın tekrar dene ya da kendi SerpApi anahtarını bağla.`, 429);

  const monthErr = await reserveMapSearches(userId, k.own, input.size * input.size);
  if (monthErr) throw new MapRunError(monthErr, 429);
  const zoom = input.radiusKm >= 8 ? 12 : input.radiusKm >= 3 ? 13 : 14;
  const points = gridPoints(input.place.lat, input.place.lng, input.radiusKm, input.size);
  const cells: GridCell[] = [];
  let failed = 0;
  // 5'erli gruplar: SerpApi'yi boğmadan makul sürede biter.
  for (let i = 0; i < points.length; i += 5) {
    await Promise.all(
      points.slice(i, i + 5).map(async (pt) => {
        try {
          const res = await mapsSearch(input.keyword, { lat: pt.lat, lng: pt.lng, zoom, apiKey: k.key });
          cells.push({ ...pt, rank: findRank(res, input.place), top: res.slice(0, 3).map((r) => ({ title: r.title, rating: r.rating })) });
        } catch {
          failed++;
        }
      }),
    );
  }
  await refundMapSearches(userId, k.own, failed).catch(() => undefined); // başarısız nokta haktan düşmez
  // Ölçülemeyen nokta uydurulmaz: yarıdan fazlası başarısızsa kaydetmeden hata ver.
  if (failed > points.length / 2) throw new MapRunError("Google Haritalar sonuçları alınamadı, biraz sonra tekrar dene.", 502);
  cells.sort((a, b) => a.row - b.row || a.col - b.col);
  const scan = { place: input.place, keyword: input.keyword, size: input.size, radiusKm: input.radiusKm, cells, weekly: input.weekly, projectDomain: input.projectDomain?.toLowerCase().replace(/^www\./, "") ?? null };
  // Düşüş yalnızca aynı ızgarayla karşılaştırılır (farklı boyut yanıltır).
  const prev = await latestMapScanFor(userId, input.keyword, input.place.name);
  const dropPoints = prev && prev.size === input.size ? mapDrop(prev.cells, cells) : 0;
  const id = await saveMapScan(userId, scan, dropPoints);
  if (input.weekly) await setMapScanWeekly(userId, id, true);
  return { id, ...scan, dropPoints, createdAt: new Date().toISOString(), failed };
}
