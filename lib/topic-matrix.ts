import type { GeoRunResult } from "../types";
import { brandMentioned, type BrandNames } from "./text-match.ts";

/**
 * Konu × marka tablosu (Peec "Topics"): her konuda her markanın kaç cevapta anıldığı, lider ve senin farkın.
 * Kendi marka için kayıtlı `mentioned` sonucu kullanılır (alt markalar dahil); rakipler metinden aranır. AI yok.
 */
export interface TopicRow {
  topic: string;
  n: number; // bu konudaki cevap sayısı
  prompts: string[];
  hits: number[]; // marka sırasıyla (0 = sen) kaç cevapta anıldı
  leader: number | null; // en çok anılan markanın sırası
  gap: number; // lider − sen (0-1), sen lidersen 0
}

export function topicMatrix(runs: GeoRunResult[], own: BrandNames, rivals: BrandNames[]): TopicRow[] {
  const brands = [own, ...rivals];
  const by = new Map<string, GeoRunResult[]>();
  for (const r of runs) {
    const t = r.topic?.trim() || "Genel";
    by.set(t, [...(by.get(t) ?? []), r]);
  }
  return [...by.entries()]
    .map(([topic, rs]) => {
      const hits = brands.map((b, i) => rs.filter((r) => (i === 0 ? r.mentioned || (!!own.aliases?.length && brandMentioned(r.responseText, own)) : brandMentioned(r.responseText, b))).length);
      const max = Math.max(...hits);
      const leader = max > 0 ? hits.indexOf(max) : null;
      return { topic, n: rs.length, prompts: [...new Set(rs.map((r) => r.promptText))], hits, leader, gap: max > 0 ? (max - hits[0]) / rs.length : 0 };
    })
    .sort((a, b) => b.gap - a.gap || b.n - a.n);
}
