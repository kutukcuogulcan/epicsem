import { CMP_RE, COM_RE, LOC_RE } from "./keyword-research.ts";

/**
 * Soru etiketleri (Peec "tags" gibi): her soruya otomatik niyet etiketleri + kullanıcının kendi etiketleri.
 * Bir soru birden çok etiket taşıyabilir; görünürlük etiket bazında ayrıca sayılır.
 */

const INFO_RE = /(?<![\p{L}])(nedir|nasıl|neden|ne zaman|ne işe yarar|nelerdir|kimdir)(?![\p{L}])/iu;
const BUDGET_RE = /(?<![\p{L}])(bütçe\p{L}*|ucuz\p{L}*|uygun fiyat\p{L}*|ekonomik|hesaplı)(?![\p{L}])/iu;
const LIST_RE = /(?<![\p{L}])(karşılaştır\p{L}*|hangisi|hangileri|listele\p{L}*|öne çık\p{L}*)(?![\p{L}])/iu;

export function autoTags(raw: string, branded: boolean): string[] {
  const text = raw.toLocaleLowerCase("tr"); // "İstanbul" regex'in i bayrağıyla "istanbul"a eşleşmez
  const t: string[] = [branded ? "Markalı" : "Markasız"];
  if (CMP_RE.test(text) || LIST_RE.test(text)) t.push("Karşılaştırma");
  if (COM_RE.test(text)) t.push("Satın alma");
  if (BUDGET_RE.test(text)) t.push("Bütçe");
  if (INFO_RE.test(text)) t.push("Bilgi");
  if (LOC_RE.test(text)) t.push("Yerel");
  return t;
}

/** Kullanıcı etiketlerini temizler: kırp, boşları ve tekrarları at, en fazla 8 etiket / 30 karakter. */
export function cleanTags(tags: unknown): string[] {
  if (!Array.isArray(tags)) return [];
  const out: string[] = [];
  for (const x of tags) {
    const t = typeof x === "string" ? x.trim().replace(/\s+/g, " ").slice(0, 30) : "";
    if (t && !out.some((o) => o.toLocaleLowerCase("tr") === t.toLocaleLowerCase("tr"))) out.push(t);
  }
  return out.slice(0, 8);
}

/** Bir sorunun bütün etiketleri: önce kullanıcınınkiler, sonra otomatikler. */
export function tagsOf(text: string, branded: boolean, custom: Record<string, string[]> = {}): string[] {
  return [...new Set([...(custom[text] ?? []), ...autoTags(text, branded)])];
}
