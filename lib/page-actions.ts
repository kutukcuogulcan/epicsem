import * as cheerio from "cheerio";

/**
 * Sayfa bazında işler (Maya / Peec "bu sayfada şunu düzelt" gibi): AI'ın son testte baktığı ya da kaynak gösterdiği
 * KENDİ sayfaların gerçek HTML'inde, AI'ın sayfayı okumasını zorlaştıran somut eksikler. AI yok; kural tabanlı.
 */

export interface PageIssue {
  id: string;
  fix: string;
  detail: string;
  impact: "yüksek" | "orta" | "düşük";
}

// www'li/www'siz, sorgu ve sondaki / farkı aynı sayfa sayılır (fetch için https://www.… da aynı sayfaya düşer).
const clean = (u: string) => u.replace(/[?#].*$/, "").replace(/\/+$/, "").replace("://www.", "://");

/** Son testte AI'ın baktığı (retrieved) ya da gösterdiği (citations) kendi sayfaları, kaç cevapta geçtiğiyle; en çok geçen ilk `max`. */
export function ownPagesFromRuns(runs: { retrieved?: string[]; citations: { url: string }[] }[], domain: string, max = 5): { url: string; count: number }[] {
  const host = domain.replace(/^www\./, "");
  const counts = new Map<string, number>();
  for (const r of runs) {
    const urls = new Set(
      [...(r.retrieved ?? []), ...r.citations.map((c) => c.url)].filter((u) => {
        try {
          const h = new URL(u).hostname.replace(/^www\./, "");
          return h === host || h.endsWith(`.${host}`);
        } catch {
          return false;
        }
      }).map(clean)
    );
    for (const u of urls) counts.set(u, (counts.get(u) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, max).map(([url, count]) => ({ url, count }));
}

/** Bir sayfanın HTML'inde AI okunurluğunu bozan eksikler. */
export function pageIssues(html: string): PageIssue[] {
  const $ = cheerio.load(html);
  const ld = $('script[type="application/ld+json"]').map((_, el) => $(el).text()).get().join(" ");
  $("script, style, noscript").remove();
  const out: PageIssue[] = [];
  const words = $("body").text().split(/\s+/).filter((w) => /\p{L}/u.test(w)).length;
  if (words < 150) {
    out.push({ id: "js_only", fix: "Sayfanın ana metni JavaScript olmadan görünmüyor; metni sunucudan HTML olarak gönder.", detail: `Ham HTML'de ~${words} kelime var`, impact: "yüksek" });
    return out; // metin yoksa diğer kontroller anlamsız
  }
  const heads = $("h1, h2, h3, h4, summary, button").map((_, el) => $(el).text()).get().join(" | ");
  const hasFaq = /sık(ça)? sorulan|s\.s\.s|\bsss\b|merak edilen/i.test(heads) || $("details summary").length >= 2;
  if (hasFaq && !/FAQPage/.test(ld))
    out.push({ id: "faq_schema", fix: "Sayfadaki sık sorulan soruları FAQPage şemasıyla işaretle.", detail: "SSS bölümü var, FAQPage yapısal verisi yok", impact: "yüksek" });
  const bareTables = $("table").filter((_, t) => $(t).find("tr").length >= 2 && !$(t).find("th").length).length;
  if (bareTables)
    out.push({ id: "table_th", fix: "Tablolara başlık hücreleri (<th>) ekle; AI tabloyu satır-sütun olarak okusun.", detail: `${bareTables} tabloda başlık hücresi yok`, impact: "orta" });
  if (!($('meta[name="description"]').attr("content") ?? "").trim())
    out.push({ id: "meta_description", fix: "Bu sayfaya kendi meta açıklamasını yaz (140-160 karakter, sayfanın cevabını özetlesin).", detail: "Meta açıklama yok", impact: "orta" });
  const h1 = $("h1").length;
  if (h1 !== 1) out.push({ id: "h1", fix: h1 ? "Sayfada tek bir H1 başlığı bırak." : "Sayfaya konuyu söyleyen bir H1 başlığı ekle.", detail: `${h1} adet H1`, impact: "düşük" });
  return out;
}

/** Sayfa sorunlarını iş listesine çevirir; anahtar sayfa + kontrol: aynı sorun testten teste tek iş kalır. */
export function pageActionItems(url: string, seenIn: number, issues: PageIssue[]) {
  const path = (() => {
    try {
      return new URL(url).pathname || "/";
    } catch {
      return url;
    }
  })();
  return issues.map((i) => ({
    title: `${path} sayfası: ${i.fix}`,
    why: `AI son testte bu sayfaya ${seenIn} cevapta baktı. ${i.detail}.`,
    impact: i.impact,
    effort: "düşük",
    key: `sayfa ${path} ${i.id}`,
  }));
}
