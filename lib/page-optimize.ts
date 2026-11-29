import { factNumbers } from "./source-origin.ts";

/**
 * İçerik optimizasyonu (Peec "optimize content" gibi): kendi sayfan ↔ AI'ın kaynak gösterdiği rakip sayfası.
 * AI somut düzenlemeler önerir; her birinin gerekçesi rakip sayfadan alıntıdır (yoksa öneri atılır). Taslaktaki
 * rakam senin sayfanda ya da marka bağlamında geçmiyorsa [NEEDS: doğrula] ile işaretlenir (uydurma rakam yayına gitmesin).
 */
export interface PageEdit {
  kind: "ekle" | "değiştir";
  where: string;
  heading: string;
  draft: string;
  why: string;
  rivalQuote: string;
}

export function optimizePrompt(own: { url: string; text: string }, rival: { url: string; text: string }, missing: string[], context: string): string {
  return `Kendi sayfamı, AI asistanlarının kaynak gösterdiği rakip sayfaya göre iyileştirmek istiyorum. Amaç: AI cevaplarında sayfamın kaynak gösterilmesi.
${context}
Rakipte olup bende karşılığı olmayan başlıklar: ${missing.slice(0, 12).join(" | ") || "yok"}

En fazla 6 somut düzenleme öner. Her biri:
- kind: "ekle" (yeni bölüm) ya da "değiştir" (mevcut bölümü güçlendir)
- where: sayfamda nereye (ör. "sayfanın başına", "'Fiyatlar' başlığından sonra")
- heading: bölüm başlığı (soru biçiminde olabilir)
- draft: eklenecek/değiştirilecek metin taslağı, Türkçe, 2-5 cümle; doğrudan cevapla başla. YALNIZCA sayfamdaki ve marka bağlamındaki bilgileri kullan; bilmediğin rakam, fiyat, özellik için [NEEDS: ne gerekli] yaz, uydurma.
- why: neden (rakip bunu nasıl karşılıyor, AI neden bunu alıntılıyor), kısa
- rivalQuote: rakip sayfadan BİREBİR kopyalanmış, en fazla 120 karakterlik kanıt parçası
Rakibin ürün/marka adlarını taslağa yazma. Yalnızca JSON: {"edits":[{"kind":"","where":"","heading":"","draft":"","why":"","rivalQuote":""}]}

BENİM SAYFAM (${own.url}):
${own.text.slice(0, 6000)}

RAKİP SAYFA (${rival.url}):
${rival.text.slice(0, 6000)}`;
}

const norm = (s: string) => s.toLocaleLowerCase("tr").replace(/[*_#>`"“”'’]/g, "").replace(/\s+/g, " ").trim();
const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

/** Rakip alıntısı rakip metninde birebir ya da kelimelerinin %80'iyle geçmeli. */
function inText(quote: string, text: string): boolean {
  if (quote.length < 8) return false;
  const t = norm(text);
  if (t.includes(norm(quote))) return true;
  const words = norm(quote).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 3);
  return words.length >= 3 && words.filter((w) => t.includes(w)).length / words.length >= 0.8;
}

/** Taslaktaki, kaynaklarda (kendi sayfa + marka bağlamı) olmayan rakamları [NEEDS: doğrula: …] ile işaretler. */
export function flagUnknownNumbers(draft: string, known: string): string {
  const k = new Set(factNumbers(known));
  const bad = factNumbers(draft).filter((n) => !k.has(n));
  let out = draft;
  for (const n of bad) out = out.replace(new RegExp(`(%\\s?)?(?<![\\d.,])${n.replace(/[.,]/g, "\\$&")}(?!\\d)(?![.,]\\d)(\\s?%)?`), (m) => `[NEEDS: doğrula: ${m.trim()}]`);
  return out;
}

export function parseEdits(raw: unknown, rivalText: string, known: string): PageEdit[] {
  const list = (raw as { edits?: unknown })?.edits;
  const out: PageEdit[] = [];
  for (const x of Array.isArray(list) ? list.slice(0, 6) : []) {
    const o = x as Record<string, unknown>;
    const kind = str(o.kind, 10) === "değiştir" ? "değiştir" : "ekle";
    const draft = str(o.draft, 1200);
    const rivalQuote = str(o.rivalQuote, 200);
    if (!draft || !inText(rivalQuote, rivalText)) continue;
    out.push({ kind, where: str(o.where, 120), heading: str(o.heading, 140), draft: flagUnknownNumbers(draft, known), why: str(o.why, 300), rivalQuote });
  }
  return out;
}
