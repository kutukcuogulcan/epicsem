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

// Kontrol kimliğine göre kod asistanına özel ek talimat (genel talimat her işte var).
const AGENT_HINT: Record<string, string> = {
  faq_schema: "Add a JSON-LD FAQPage block built ONLY from the questions and answers already visible on this page (same wording). Do not add new questions.",
  table_th: "Turn the first row (or first column) of each data table into header cells (<th scope=\"col\"/\"row\">) and add a <caption> describing the table. Do not change the data.",
  meta_description: "Write a 140-160 character meta description that summarises what this page already says. No claims that are not on the page.",
  h1: "Make sure the page has exactly one <h1> that states the page topic; demote other <h1>s to <h2>.",
  js_only: "Make the main text render in the server HTML (SSR/SSG or static markup) so it is visible without JavaScript.",
  stale: "Refresh this page's content: check every fact, price, rate and date against the current source of truth and update what changed; show a visible 'last updated' date and set dateModified in the page's JSON-LD. Do not invent facts — list anything you cannot verify as TODO for a human.",
  llms_txt: "Create /llms.txt (llmstxt.org format): a one-paragraph site summary and links to the most important pages, using only existing URLs and wording from the site.",
};

/**
 * Sayfa/teknik iş → Claude Code, Cursor, Copilot'a yapıştırılacak düzeltme metni (Sonicar "AI agent prompt" gibi).
 * Dış kaynak (kaynak …) ve AI özeti işleri kodla çözülmez → null.
 */
export function agentPrompt(item: { key: string; title: string; why: string; domain: string }): string | null {
  const m = /^(sayfa|teknik) (?:(\/\S*) )?(\S+)$/.exec(item.key);
  if (!m) return null;
  const host = item.domain.replace(/^www\./, "");
  const url = m[2] ? `https://${host}${m[2]}` : `https://${host}`;
  return [
    `Fix this AI-visibility issue in this website's codebase.`,
    `Page: ${url}`,
    `Task: ${item.title}`,
    `Why: ${item.why}`,
    AGENT_HINT[m[3]] ? `How: ${AGENT_HINT[m[3]]}` : "",
    `Rules: find the template/component that renders this page; keep the design unchanged; do not invent facts, prices or claims — use only content that already exists; if something is unknown, leave a TODO comment. Show me the diff before committing.`,
  ].filter(Boolean).join("\n");
}

export type PlanBucket = "hafta" | "ay" | "çeyrek";
/** İş → plan dilimi ve gün sayısı (Peec/009 tarzı tarihli plan): yüksek etkili kolay işler bu hafta, gerisi bu ay ya da 90 gün içinde. */
export function planBucket(impact: string, effort: string): { bucket: PlanBucket; days: number } {
  if (impact === "yüksek" && effort !== "yüksek") return { bucket: "hafta", days: 7 };
  if (impact === "yüksek" || (impact === "orta" && effort === "düşük")) return { bucket: "ay", days: 30 };
  return { bucket: "çeyrek", days: 90 };
}
/** Hedef tarih: işin listeye girdiği gün + dilimin gün sayısı. */
export function dueDate(item: { createdAt: string; impact: string; effort: string }): Date {
  return new Date(new Date(item.createdAt).getTime() + planBucket(item.impact, item.effort).days * 864e5);
}
