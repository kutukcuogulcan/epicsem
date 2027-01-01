/**
 * Kelime zorluğu (0–100). İki yol, ikisi de SerpApi'yi çağırmaz:
 * - keywordDifficulty: kelimenin kendisinden (uzunluk, niyet, reklam rekabeti). Planlayıcı.
 * - serpDifficulty: kayıtlı ilk 10'un Domain Rating'inden, ilk 3 sıra 2 kat ağırlıklı. Sıra Takibi.
 */
import type { KeywordIntent } from "@/lib/keyword-research";

export type KdBand = "Kolay" | "Orta" | "Zor";
export const kdBand = (score: number): KdBand => (score < 30 ? "Kolay" : score < 60 ? "Orta" : "Zor");

const WORDS = [0, 30, 20, 10]; // 1, 2, 3 kelime; 4+ kelime 0
const INTENT: Record<KeywordIntent, number> = { commercial: 15, comparison: 15, local: 5, question: -10, informational: 0 };
const COMP = { LOW: 0, MEDIUM: 10, HIGH: 20 } as const;

// shortcut: ağırlıklar elle seçildi, gerçek KD verisiyle ayarlanmadı; ölçülmüş KD kaynağı gelirse onunla kalibre et.
export function keywordDifficulty(keyword: string, intent: KeywordIntent, competition?: keyof typeof COMP | null): number {
  const n = keyword.trim().split(/\s+/).filter(Boolean).length;
  const s = 20 + (WORDS[n] ?? 0) + INTENT[intent] + (competition ? COMP[competition] : 0);
  return Math.max(0, Math.min(100, s));
}

/** DR'ı bilinmeyen site hesaba katılmaz; ilk 10'da 5'ten az bilinen site varsa null (kelimeden hesaplanır). */
export function serpDifficulty(top: { p: number; d: string }[], dr: Record<string, number | null>): number | null {
  let sum = 0;
  let weight = 0;
  let known = 0;
  for (const x of top) {
    const v = x.p <= 10 ? dr[x.d] : null;
    if (v == null) continue;
    const w = x.p <= 3 ? 2 : 1;
    sum += v * w;
    weight += w;
    known++;
  }
  return known >= 5 ? Math.round(sum / weight) : null;
}
