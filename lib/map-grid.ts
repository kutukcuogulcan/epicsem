/** Harita sıra takibi: işletmenin çevresine ızgara noktaları, sonuçlarda sırasını bulma, özet. Saf, test edilebilir. */

export interface GridPoint { row: number; col: number; lat: number; lng: number }
export interface LocalResult { position: number; title: string; placeId: string | null; rating: number | null; reviews: number | null; address: string | null; lat: number | null; lng: number | null }
export interface GridCell extends GridPoint { rank: number | null; top: { title: string; rating: number | null }[] }

/** size×size ızgara; merkez işletme, kenarlar merkezden radiusKm uzakta. */
export function gridPoints(lat: number, lng: number, radiusKm: number, size: number): GridPoint[] {
  const half = (size - 1) / 2;
  const step = half ? radiusKm / half : 0;
  const dLat = step / 111.32;
  const dLng = step / (111.32 * Math.cos((lat * Math.PI) / 180));
  const out: GridPoint[] = [];
  for (let row = 0; row < size; row++)
    for (let col = 0; col < size; col++) out.push({ row, col, lat: +(lat + (half - row) * dLat).toFixed(6), lng: +(lng + (col - half) * dLng).toFixed(6) });
  return out;
}

const norm = (s: string) => s.toLocaleLowerCase("tr-TR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/[^a-z0-9]/g, "");

/** İşletmenin sonuçlardaki sırası: önce place_id, yoksa ad eşleşmesi. Bulunamazsa null (ilk sayfada değil). */
export function findRank(results: LocalResult[], target: { name: string; placeId: string | null }): number | null {
  const byId = target.placeId ? results.find((r) => r.placeId === target.placeId) : undefined;
  const n = norm(target.name);
  const hit = byId ?? (n.length >= 3 ? results.find((r) => norm(r.title) === n) : undefined);
  return hit ? hit.position : null;
}

export function summarizeGrid(cells: { rank: number | null }[]) {
  const ranks = cells.map((c) => c.rank).filter((r): r is number => r != null);
  return {
    points: cells.length,
    found: ranks.length,
    top3: ranks.filter((r) => r <= 3).length,
    avgRank: ranks.length ? +(ranks.reduce((a, b) => a + b, 0) / ranks.length).toFixed(1) : null,
  };
}

/** Izgarada en sık ilk 3'e giren rakip işletmeler. */
export function topRivals(cells: GridCell[], ownName: string, limit = 5) {
  const own = norm(ownName);
  const m = new Map<string, number>();
  for (const c of cells) for (const t of c.top.slice(0, 3)) if (norm(t.title) !== own) m.set(t.title, (m.get(t.title) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([title, top3]) => ({ title, top3 }));
}

/** Önceki taramaya göre kayıp: ilk 3'teki ya da görünen nokta sayısındaki en büyük düşüş (yoksa 0). */
export function mapDrop(prev: { rank: number | null }[], cur: { rank: number | null }[]): number {
  const a = summarizeGrid(prev);
  const b = summarizeGrid(cur);
  return Math.max(0, a.top3 - b.top3, a.found - b.found);
}
