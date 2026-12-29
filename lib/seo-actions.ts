/**
 * Öneri motorunun SEO kaynakları (AI yok, kod tespit eder): site taraması ve sıra takibi → Yapılacaklar işi.
 * Ahrefs/Semrush gibi sorunlar gruplanır ("143 sayfada canonical eksik" tek iş); açıklama ve adımlar ISSUE_INFO'dan.
 */
import { CRITICAL_ISSUES, ISSUE_INFO, ISSUE_LABEL, ISSUE_SEVERITY } from "./bulk-labels.ts";
import type { BulkImportResult } from "@/types";

export interface NewAction {
  key: string;
  title: string;
  why: string;
  impact: string;
  effort: string;
}

const EFFORT: Record<string, string> = { kolay: "düşük", orta: "orta", zor: "yüksek" };
// Bildirim düzeyinde olup yine de iş olması gerekenler (Site Denetimi raporundaki öncelik listesiyle aynı).
const NOTICE_BUT_TODO = new Set(["missing-schema", "noindex-tag", "non-indexable"]);
const pathOf = (u: string) => {
  try {
    const x = new URL(u);
    return x.pathname + x.search;
  } catch {
    return u;
  }
};

/** Taramadaki her sorun türü → tek iş; etkilenen sayfa sayısı ve ilk 3 örnek adresle. */
export function siteCrawlActions(r: Pick<BulkImportResult, "rows">): NewAction[] {
  const sev = (c: string) => ISSUE_SEVERITY[c] ?? "notice";
  const pages = new Map<string, string[]>();
  for (const row of r.rows) for (const c of row.issues) pages.set(c, [...(pages.get(c) ?? []), row.url]);
  return [...pages]
    .filter(([c]) => sev(c) !== "notice" || NOTICE_BUT_TODO.has(c))
    .map(([c, urls]) => {
      const info = ISSUE_INFO[c];
      const ex = urls.slice(0, 3).map(pathOf).join(", ") + (urls.length > 3 ? ` ve ${urls.length - 3} sayfa daha` : "");
      return {
        key: `site ${c}`,
        title: `${ISSUE_LABEL[c] ?? c}: ${urls.length} sayfa`,
        why: [info?.why, info?.steps.length ? `Nasıl düzeltilir: ${info.steps.join(" ")}` : "", `Sayfalar: ${ex}`].filter(Boolean).join("\n"),
        impact: sev(c) === "error" || CRITICAL_ISSUES.has(c) ? "yüksek" : (info?.impact ?? "düşük"),
        effort: EFFORT[info?.effort ?? ""] ?? "orta",
      };
    });
}

export const rankKey = (k: { gl: string; keyword: string }) => `sira ${k.gl} ${k.keyword}`.slice(0, 200);

/** Sıra takibinde 4–20. sıradaki kelimeler "kolay kazanç": ilk 3'e ya da ilk sayfaya yakın. En yakın 10 kelime. */
export function rankActions(kws: { gl: string; keyword: string; lastPosition: number | null; lastUrl: string | null }[]): NewAction[] {
  return kws
    .filter((k): k is typeof k & { lastPosition: number } => k.lastPosition != null && k.lastPosition >= 4 && k.lastPosition <= 20)
    .sort((a, b) => a.lastPosition - b.lastPosition)
    .slice(0, 10)
    .map((k) => {
      const first = k.lastPosition <= 10;
      return {
        key: rankKey(k),
        title: `"${k.keyword}" kelimesinde ${k.lastPosition}. sıradasın: ${k.lastUrl ? pathOf(k.lastUrl) : "sayfanı"} güçlendir`,
        why: first
          ? "İlk sayfadasın ama ilk 3'te değilsin; tıklamaların çoğu ilk sonuçlara gider.\nNasıl: SERP Analizi'nde bu kelimenin ilk 10'unu aç; onların cevapladığı alt başlıkları, SSS'yi ve güncel bilgileri sayfana ekle, sitenin ilgili sayfalarından bu sayfaya link ver."
          : "İkinci sayfadasın; ilk 10'a girmek için küçük bir iyileştirme yetebilir.\nNasıl: SERP Analizi'nde ilk 10'la karşılaştır; eksik konuları ekle, title'da kelimeyi öne al, iç linklerle destekle.",
        impact: first ? "yüksek" : "orta",
        effort: "orta",
      };
    });
}
