/**
 * SERP Sensörü: takip edilen kelimelerde Google ilk 10'unun günden güne ne kadar oynadığı.
 * Sıra Takibi'nin her kontrolde kaydettiği ilk 10'dan hesaplanır (kodla, ek arama yok).
 */
import type { SerpSnap } from "./rank-explain";

export interface SensorRow { keywordId: number; keyword: string; at: string; serp: SerpSnap }

const norm = (u: string) => u.replace(/^https?:\/\/(www\.)?/i, "").replace(/[#?].*$/, "").replace(/\/+$/, "").toLowerCase();

/** İki kontrol arası değişim, 0 (aynı) – 10 (ilk 10'un tamamı değişti). İlk 10 dışı = 11. sıra. */
export function serpChange(a: SerpSnap, b: SerpSnap): number {
  const pa = new Map(a.top.map((r) => [norm(r.u), r.p]));
  const pb = new Map(b.top.map((r) => [norm(r.u), r.p]));
  let sum = 0;
  for (const u of new Set([...pa.keys(), ...pb.keys()])) sum += Math.abs(Math.min(pa.get(u) ?? 11, 11) - Math.min(pb.get(u) ?? 11, 11));
  // Tamamen yenilenen bir ilk 10'da toplam 110 olur (eski 10 sonuç + yeni 10 sonuç, her biri Σ(11-p) = 55).
  return Math.round(Math.min(sum / 11, 10) * 10) / 10;
}

// shortcut: eşikler sezgisel (günlük tipik oynama 0-2); yeterli geçmiş birikince gerçek dağılıma göre ayarla.
export const sensorLevel = (s: number) => (s < 2 ? "Sakin" : s < 5 ? "Hareketli" : "Çok hareketli");

const dayOf = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" });
const domains = (s: SerpSnap) => new Set(s.top.map((r) => r.d));

export function serpSensor(rows: SensorRow[]) {
  const byKw = new Map<number, SensorRow[]>();
  for (const r of rows) byKw.set(r.keywordId, [...(byKw.get(r.keywordId) ?? []), r]);
  const perDay = new Map<string, number[]>();
  const keywords: { keyword: string; score: number; at: string; entered: string[]; left: string[] }[] = [];
  for (const list of byKw.values()) {
    list.sort((x, y) => x.at.localeCompare(y.at));
    for (let i = 1; i < list.length; i++) {
      const d = dayOf(list[i].at);
      perDay.set(d, [...(perDay.get(d) ?? []), serpChange(list[i - 1].serp, list[i].serp)]);
    }
    if (list.length >= 2) {
      const [a, b] = [list[list.length - 2], list[list.length - 1]];
      const [da, db] = [domains(a.serp), domains(b.serp)];
      keywords.push({ keyword: b.keyword, score: serpChange(a.serp, b.serp), at: b.at, entered: [...db].filter((x) => !da.has(x)), left: [...da].filter((x) => !db.has(x)) });
    }
  }
  const days = [...perDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, xs]) => ({ date, score: Math.round((xs.reduce((s, x) => s + x, 0) / xs.length) * 10) / 10, keywords: xs.length }));
  const latestPerKw = [...byKw.values()].map((l) => l[l.length - 1]);
  const aiKnown = latestPerKw.filter((r) => typeof r.serp.ai === "boolean");
  return {
    days,
    today: days.length ? days[days.length - 1].score : null,
    avg: days.length ? Math.round((days.reduce((s, d) => s + d.score, 0) / days.length) * 10) / 10 : null,
    aiShare: aiKnown.length ? Math.round((aiKnown.filter((r) => r.serp.ai).length / aiKnown.length) * 100) : null,
    keywords: keywords.sort((a, b) => b.score - a.score),
    tracked: byKw.size,
  };
}
