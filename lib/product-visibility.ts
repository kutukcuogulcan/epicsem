import type { GeoRunResult } from "../types";
import { trLower } from "./text-match.ts";

/**
 * Ürün görünürlüğü (Peec'teki alışveriş görünürlüğünün karşılığı): AI cevaplarında hangi ÜRÜNLER öneriliyor.
 * AI yalnızca cevaplardaki ürün adlarını çıkarır (1 sorgu); sayım kodla yapılır — cevaplarda geçmeyen ad atılır.
 */
export interface ProductRow {
  name: string;
  brand: string;
  own: boolean;
  answers: number;
  engines: string[];
}

/** AI'a gidecek metin: markaların geçtiği cümleler (boyut sınırlı). */
export function productExcerpts(runs: GeoRunResult[], brandNames: string[], max = 14000): string {
  const names = brandNames.map(trLower).filter(Boolean);
  const out: string[] = [];
  let len = 0;
  for (const r of runs) {
    for (const s of r.responseText.split(/(?<=[.!?])\s+|\n+/)) {
      const t = s.trim();
      if (t.length < 12 || !names.some((n) => trLower(t).includes(n))) continue;
      if (len + t.length > max) return out.join("\n");
      out.push(t);
      len += t.length + 1;
    }
  }
  return out.join("\n");
}

export function productPrompt(brand: string, aliases: string[], competitors: string[], excerpts: string): string {
  return `Below are sentences from AI assistant answers (ChatGPT, Claude…) that mention brands. Extract the specific PRODUCTS / product lines that are recommended or named (e.g. "Pro Plan Sterilised", "Royal Canin Renal", "Axess kredi kartı") — not generic categories, not company names alone.
Tracked brands: ${brand}${aliases.length ? ` (its sub-brands: ${aliases.join(", ")})` : ""}; competitors: ${competitors.join(", ") || "—"}.
For each product give the exact name as written in the text and which brand it belongs to (use the tracked brand name "${brand}" for its sub-brands; "Diğer" if none of the tracked brands).
SENTENCES:
${excerpts}
Return ONLY JSON: {"products":[{"name":"exact product name as in the text","brand":"brand"}]}`;
}

/** AI'ın çıkardığı adları cevaplarda doğrular ve sayar; en çok anılan önce. */
export function countProducts(raw: Record<string, unknown>, runs: GeoRunResult[], ownBrand: string): ProductRow[] {
  const seen = new Set<string>();
  const rows: ProductRow[] = [];
  for (const p of Array.isArray(raw.products) ? raw.products : []) {
    const name = String((p as any)?.name ?? "").trim().replace(/\s+/g, " ").slice(0, 80);
    const key = trLower(name);
    if (name.length < 3 || seen.has(key)) continue;
    seen.add(key);
    const hits = runs.filter((r) => trLower(r.responseText).includes(key));
    if (!hits.length) continue; // cevaplarda geçmiyorsa (AI uydurduysa) atılır
    const brand = String((p as any)?.brand ?? "Diğer").trim().slice(0, 60) || "Diğer";
    rows.push({ name, brand, own: trLower(brand) === trLower(ownBrand), answers: hits.length, engines: [...new Set(hits.map((r) => r.engine))] });
  }
  return rows.sort((a, b) => b.answers - a.answers).slice(0, 30);
}

export interface ProductDetail extends ProductRow {
  /** Cevapta ilk önerilen ürün olduğu cevap sayısı. */
  firsts: number;
  /** AI'ın söylediği fiyatlar, cevaptaki haliyle (ürünün geçtiği cümleden). */
  prices: string[];
  /** Ürünün geçtiği cevaplarda kaynak gösterilen mağaza / pazar yeri siteleri (en çok önce). */
  stores: string[];
  prompts: string[];
  /** Markasız (marka adı geçmeyen) sorulardaki cevap sayısı. */
  unbranded: number;
  /** Konu → cevap sayısı. */
  topics: Record<string, number>;
}

export interface ProductSharePoint {
  at: string;
  answers: number;
  /** Ürün öneren cevapların oranı (0-100) ve ürün öneren cevap başına ortalama ürün sayısı. */
  rate: number;
  perAnswer: number;
  /** Kendi ürünlerinden en az birinin geçtiği cevap oranı (0-100). */
  own: number;
}

/** Bir testte ürün geçen cevap oranı; ürün listesi verilir (eski testler bugünkü listeyle ölçülür). */
export function productShare(at: string, runs: GeoRunResult[], names: string[], ownNames: string[]): ProductSharePoint {
  const keys = names.map(trLower), own = ownNames.map(trLower);
  let withP = 0, total = 0, withOwn = 0;
  for (const r of runs) {
    const t = trLower(r.responseText);
    const n = keys.filter((k) => t.includes(k)).length;
    if (n) (withP++, (total += n));
    if (own.some((k) => t.includes(k))) withOwn++;
  }
  const pct = (x: number) => (runs.length ? Math.round((x / runs.length) * 100) : 0);
  return { at, answers: runs.length, rate: pct(withP), perAnswer: withP ? Math.round((total / withP) * 10) / 10 : 0, own: pct(withOwn) };
}

const PRICE = /(?:₺\s?\d[\d.,]*|\d{1,3}(?:[.\s]\d{3})*(?:,\d{1,2})?\s?(?:TL|₺|TRY|lira)(?![\p{L}]))/iu;
const host = (u: string) => {
  try {
    return new URL(u).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
};

/**
 * Peec "Shopping" gibi ayrıntı, AI'sız: sayılmış ürünlere cevaplardan ilk sıra, fiyat, mağaza ve soru eklenir.
 * Fiyat yalnızca ürün adının geçtiği cümleden alınır (başka ürünün fiyatı karışmasın).
 */
export function enrichProducts(rows: ProductRow[], runs: GeoRunResult[], isStore: (domain: string, urls: string[]) => boolean, brandNames: string[] = []): ProductDetail[] {
  // Yalnızca marka adı (ör. "Royal Canin") ürün değildir: eski kayıtlarda AI bunları da çıkarmıştı.
  const brands = new Set(brandNames.map(trLower));
  rows = rows.filter((r) => !brands.has(trLower(r.name)) && trLower(r.name) !== trLower(r.brand));
  const keys = rows.map((r) => trLower(r.name));
  const firsts = new Map<string, number>();
  for (const r of runs) {
    const t = trLower(r.responseText);
    const first = keys.map((k) => ({ k, at: t.indexOf(k) })).filter((x) => x.at >= 0).sort((a, b) => a.at - b.at)[0];
    if (first) firsts.set(first.k, (firsts.get(first.k) ?? 0) + 1);
  }
  return rows.map((row, i) => {
    const key = keys[i];
    const hits = runs.filter((r) => trLower(r.responseText).includes(key));
    // Fiyat: ürün adından sonraki 80 karakterde, araya başka ürün adı girmeden gelen ilk fiyat (cümlede birkaç ürün olabilir).
    const prices = new Set<string>();
    for (const r of hits) {
      const text = r.responseText;
      const low = trLower(text);
      for (let at = low.indexOf(key); at >= 0; at = low.indexOf(key, at + key.length)) {
        const from = at + key.length;
        const win = text.slice(from, from + 80);
        const stop = Math.min(...keys.filter((k) => k !== key).map((k) => trLower(win).indexOf(k)).filter((x) => x >= 0), win.length);
        const m = win.slice(0, stop).split(/\n/)[0].match(PRICE);
        if (m) prices.add(m[0].trim());
      }
    }
    const storeCount = new Map<string, number>();
    for (const r of hits)
      for (const c of r.citations ?? []) {
        const d = host(c.url);
        if (d && isStore(d, [c.url])) storeCount.set(d, (storeCount.get(d) ?? 0) + 1);
      }
    return {
      ...row,
      firsts: firsts.get(key) ?? 0,
      prices: [...prices].slice(0, 3),
      stores: [...storeCount.entries()].sort((a, b) => b[1] - a[1]).map(([d]) => d).slice(0, 4),
      prompts: [...new Set(hits.map((r) => r.promptText))].slice(0, 3),
      unbranded: hits.filter((r) => !r.branded).length,
      topics: hits.reduce<Record<string, number>>((o, r) => ((o[r.topic || "Genel"] = (o[r.topic || "Genel"] ?? 0) + 1), o), {}),
    };
  });
}

export interface ShoppingCardRow {
  title: string;
  /** Kartın çıktığı cevap sayısı. */
  answers: number;
  prices: string[];
  merchants: string | null;
  domain: string | null;
  url: string | null;
  image: string | null;
  rating: { value: number; max: number; votes: number } | null;
  own: boolean;
}

/**
 * ChatGPT arayüzünün alışveriş kartları (yalnızca DataForSEO ChatGPT kaynağıyla ölçülen cevaplarda var).
 * measured: kart verisi taşıyabilen cevap sayısı (ChatGPT arayüz cevapları); null ise bu testte kaynak yoktu.
 */
export function shoppingCards(runs: GeoRunResult[], ownNames: string[], ownDomain: string): { measured: number | null; withCards: number; cards: ShoppingCardRow[] } {
  const scraped = runs.filter((r) => r.engine === "openai" && /arayüz/.test(r.model));
  if (!scraped.length) return { measured: null, withCards: 0, cards: [] };
  const own = ownNames.map(trLower).filter(Boolean);
  const dom = ownDomain.toLowerCase().replace(/^www\./, "");
  const by = new Map<string, ShoppingCardRow>();
  let withCards = 0;
  for (const r of scraped) {
    const ps = r.shoppingProducts ?? [];
    if (ps.length) withCards++;
    const seen = new Set<string>();
    for (const p of ps) {
      const k = trLower(p.title);
      if (seen.has(k)) continue;
      seen.add(k);
      const row = by.get(k) ?? { title: p.title, answers: 0, prices: [], merchants: p.merchants, domain: p.domain, url: p.url, image: p.image, rating: p.rating, own: own.some((n) => trLower(p.title).includes(n)) || (!!p.domain && p.domain.replace(/^www\./, "") === dom) };
      row.answers++;
      const price = p.price != null ? `${p.price.toLocaleString("tr-TR")} ${p.currency ?? ""}`.trim() : null;
      if (price && !row.prices.includes(price)) row.prices.push(price);
      by.set(k, row);
    }
  }
  return { measured: scraped.length, withCards, cards: [...by.values()].sort((a, b) => b.answers - a.answers).slice(0, 30) };
}
