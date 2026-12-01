/**
 * GEO öncelikli işlerinin takibi (Peec Actions / Maya action items gibi): AI özetindeki işler kalıcı listeye girer,
 * kullanıcı "yapılıyor / yapıldı / gizle" işaretler; "yapıldı" günündeki görünürlük sonraki testlerle karşılaştırılır.
 */
import type { ReadinessCheck } from "./agent-readiness-types";

export type ActionStatus = "open" | "doing" | "done" | "dismissed";

export interface ActionItem {
  id: number;
  domain: string;
  key: string;
  title: string;
  why: string;
  impact: string;
  effort: string;
  status: ActionStatus;
  createdAt: string;
  doneAt: string | null;
  /** "Yapıldı" işaretlendiği andaki görünürlük (0-1). */
  doneVisibility: number | null;
}

/** Aynı işi testten teste eşleştirmek için: küçük harf, Türkçe harfler sadeleşir, noktalama atılır, ilk 12 kelime. */
export function actionKey(title: string): string {
  return title
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s").replace(/ö/g, "o").replace(/ç/g, "c")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 12)
    .join(" ");
}

/** "Yapıldı"dan sonraki değişim: işaretlenen günkü görünürlük → son test; o tarihten sonra test yoksa null. */
export function sinceDone(item: Pick<ActionItem, "doneAt" | "doneVisibility">, tests: { createdAt: string; visibility: number }[]) {
  if (!item.doneAt || item.doneVisibility == null) return null;
  const after = tests.filter((t) => t.createdAt > item.doneAt!).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  if (!after.length) return { tests: 0, from: item.doneVisibility, to: null as number | null };
  return { tests: after.length, from: item.doneVisibility, to: after[after.length - 1].visibility };
}

/**
 * Sitenin teknik AI hazırlık kontrolünde (AI'sız, gerçek istekler) geçemeyen maddeler → somut iş.
 * Yalnızca 1-3. seviye (erişim, bulunabilirlik, okunabilirlik); 4-5 (MCP, ajan ticareti) çoğu site için erken.
 * Anahtar kontrol kimliği: aynı sorun her testte tek iş kalır.
 * shortcut: kontrol sonradan geçerse iş kendiliğinden kapanmaz; kullanıcı "yapıldı" işaretler.
 */
export function readinessActions(checks: ReadinessCheck[], domain: string) {
  return checks
    .filter((c) => c.level <= 3 && (c.outcome === "fail" || c.outcome === "warn"))
    .map((c) => ({
      title: `${domain}: ${c.fix}`,
      why: `${c.title}: ${c.detail}. ${c.why}`,
      impact: c.tier === "gate" && c.level <= 2 ? "yüksek" : c.tier === "gate" ? "orta" : "düşük",
      effort: "düşük",
      key: `teknik ${c.id}`,
    }));
}
