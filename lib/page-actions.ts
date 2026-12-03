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

const NON_HTML = /\.(pdf|docx?|xlsx?|pptx?|jpe?g|png|gif|webp|svg|zip|mp4|txt|xml|json)$/i;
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
          const x = new URL(u);
          const h = x.hostname.replace(/^www\./, "");
          // PDF, görsel, belge vb. sayfa değil: HTML kontrolleri anlamsız iş üretir.
          return (h === host || h.endsWith(`.${host}`)) && !NON_HTML.test(x.pathname);
        } catch {
          return false;
        }
      }).map(clean)
    );
    for (const u of urls) counts.set(u, (counts.get(u) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, max).map(([url, count]) => ({ url, count }));
}

/** Sayfanın son güncellenme tarihi: JSON-LD dateModified, meta (article:modified_time vb.), <time datetime>. Bulunamazsa null (tahmin yok).
 * Sunucunun Last-Modified başlığı kullanılmaz: CDN önbelleğinin tarihini verir, bayat sayfayı taze gösterir. */
export function pageModifiedAt(html: string): Date | null {
  const $ = cheerio.load(html);
  const cands: string[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    for (const m of $(el).text().matchAll(/"dateModified"\s*:\s*"([^"]+)"/g)) cands.push(m[1]);
  });
  for (const sel of ['meta[property="article:modified_time"]', 'meta[property="og:updated_time"]', 'meta[name="last-modified"]', 'meta[itemprop="dateModified"]'])
    cands.push($(sel).attr("content") ?? "");
  cands.push($("time[itemprop=dateModified]").attr("datetime") ?? "");
  const found = cands.map((c) => new Date(c)).filter((d) => !isNaN(d.getTime()) && d.getTime() <= Date.now() + 864e5);
  return found.length ? new Date(Math.max(...found.map((d) => d.getTime()))) : null;
}

/** Bir sayfanın HTML'inde AI okunurluğunu bozan eksikler; `modifiedAt` verilirse 30 günden eskiyse güncelleme işi. */
export function pageIssues(html: string, modifiedAt?: Date | null, now = new Date()): PageIssue[] {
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
  if (modifiedAt) {
    const days = Math.floor((now.getTime() - modifiedAt.getTime()) / 864e5);
    if (days > 30)
      out.push({ id: "stale", fix: "Sayfanın içeriğini güncelle (bilgi, fiyat, tarih) ve güncelleme tarihini sayfada göster.", detail: `Son güncelleme ${days} gün önce (${modifiedAt.toISOString().slice(0, 10)})`, impact: days > 180 ? "yüksek" : "orta" });
  }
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

/**
 * Dış kaynak işleri (Peec "listicle / editorial" gibi): AI'ın son testte kaynak gösterdiği başkasının sayfaları, kaç cevapta.
 * Kendi siten ve rakip siteleri hariç; en çok gösterilen ilk `max`.
 */
export function thirdPartyPages(runs: { citations: { url: string }[] }[], exclude: string[], max = 8): { url: string; count: number }[] {
  const ex = exclude.map((d) => d.replace(/^www\./, "")).filter(Boolean);
  const counts = new Map<string, number>();
  for (const r of runs)
    for (const u of new Set(r.citations.map((c) => clean(c.url)))) {
      let h = "";
      try {
        h = new URL(u).hostname.replace(/^www\./, "");
      } catch {
        continue;
      }
      if (ex.some((d) => h === d || h.endsWith(`.${d}`)) || new URL(u).pathname.length < 2) continue; // ana sayfalar iş üretmez
      counts.set(u, (counts.get(u) ?? 0) + 1);
    }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, max).map(([url, count]) => ({ url, count }));
}

// Kesme işareti boşluk olur: "Bonus'un" → "bonus un" (marka bulunur), "Bonuslu" bulunmaz.
const fold = (s: string) => s.toLocaleLowerCase("tr").replace(/['’]/g, " ");
/** Sayfada hangi markalar geçiyor (kelime sınırıyla); `own` kendi adın ve alt markaların. */
export function brandsOnPage(html: string, own: string[], rivals: string[]): { title: string; own: boolean; rivals: string[] } {
  const $ = cheerio.load(html.replace(/</g, " <")); // etiket sınırında boşluk: "…kartları</h1><p>Bonus" yapışmasın
  const title = ($("h1").first().text() || $("title").text()).replace(/\s+/g, " ").trim();
  $("script, style, noscript, nav, footer, header").remove();
  const text = ` ${fold($("body").text().replace(/\s+/g, " "))} `;
  const has = (n: string) => n.trim().length >= 2 && new RegExp(`[^\\p{L}]${fold(n).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[^\\p{L}]`, "u").test(text);
  return { title: title.slice(0, 120), own: own.some(has), rivals: rivals.filter(has) };
}

/** Rakiplerin geçip senin geçmediğin dış sayfa → yazarla iletişim işi. En az 2 rakip: karşılaştırma/liste/haber sayfası;
 * tek markalı sayfa çoğunlukla o markanın kendi (ana şirket) sayfasıdır; başlığı/adresi liste-karşılaştırma gibiyse yine iş. */
export function earnedActionItem(url: string, seenIn: number, p: { title: string; own: boolean; rivals: string[] }) {
  const listLike = /en[- ]iyi|tavsiye|öneri|oneri|hangisi|karşılaştır|karsilastir|kıyas|liste|top[- ]?\d|best|vs\b|alternatif/i.test(`${p.title} ${url}`);
  if (p.own || !p.rivals.length || (p.rivals.length < 2 && !listLike)) return null;
  let host = url;
  try {
    host = new URL(url).hostname.replace(/^www\./, "");
  } catch {
    /* adres olduğu gibi */
  }
  return {
    title: `${host}: "${p.title || url}" sayfasına girmek için yazar ya da editörle iletişime geç`,
    why: `AI bu sayfayı ${seenIn} cevapta kaynak gösterdi. Sayfada ${p.rivals.join(", ")} var, sen yoksun. ${url}`,
    impact: seenIn >= 2 ? "yüksek" : "orta",
    effort: "orta",
    key: `kaynak ${url.replace(/^https?:\/\//, "")}`.slice(0, 200),
  };
}
