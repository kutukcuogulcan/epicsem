import * as cheerio from "cheerio";

/** Ücretsiz meta etiket kontrolü: tek sayfanın HTML'inden title, açıklama, canonical, robots, OG/Twitter, H1, viewport, dil, şema. Saf; test: scripts/check-meta-check.mjs. */

export type MetaStatus = "ok" | "warn" | "bad";
export interface MetaItem {
  key: string;
  label: string;
  status: MetaStatus;
  detail: string;
  fix?: string;
}
export interface MetaCheck {
  url: string;
  title: string | null;
  description: string | null;
  ogImage: string | null;
  items: MetaItem[];
  score: number;
}

const clean = (v: string | undefined | null) => (v ?? "").replace(/\s+/g, " ").trim() || null;
const abs = (v: string | null, base: string) => {
  if (!v) return null;
  try {
    return new URL(v, base).toString();
  } catch {
    return v;
  }
};
const noSlash = (u: string) => u.replace(/#.*$/, "").replace(/\/$/, "");

export function checkMeta(html: string, url: string): MetaCheck {
  const $ = cheerio.load(html);
  const meta = (sel: string) => clean($(sel).first().attr("content"));
  const titles = $("head title, title").toArray().map((t) => clean($(t).text())).filter(Boolean) as string[];
  const title = titles[0] ?? null;
  const description = meta('meta[name="description" i]');
  const canonical = abs(clean($('link[rel="canonical" i]').first().attr("href")), url);
  const robots = (meta('meta[name="robots" i]') ?? "").toLowerCase();
  const h1s = $("h1").toArray().map((h) => clean($(h).text())).filter(Boolean) as string[];
  const og = { title: meta('meta[property="og:title" i]'), description: meta('meta[property="og:description" i]'), image: abs(meta('meta[property="og:image" i]'), url) };
  const tw = meta('meta[name="twitter:card" i]');
  const lang = clean($("html").attr("lang"));
  const viewport = meta('meta[name="viewport" i]');
  const schema = $('script[type="application/ld+json" i]').length;

  const items: MetaItem[] = [];
  const t = title?.length ?? 0;
  items.push(
    !title
      ? { key: "title", label: "Sayfa başlığı (title)", status: "bad", detail: "Yok", fix: "Sayfanın konusunu ve ana anahtar kelimeyi içeren 30-60 karakterlik bir <title> ekle." }
      : t < 30 || t > 60
        ? { key: "title", label: "Sayfa başlığı (title)", status: "warn", detail: `${t} karakter: “${title}”`, fix: t > 60 ? "Google 60 karakterden sonrasını genelde keser; önemli kelimeyi başa al ve kısalt." : "Çok kısa; ana kelimeyi ve fark yaratan bir ifadeyi ekle (30-60 karakter)." }
        : { key: "title", label: "Sayfa başlığı (title)", status: "ok", detail: `${t} karakter: “${title}”` },
  );
  if (titles.length > 1) items.push({ key: "title-dup", label: "Birden fazla title etiketi", status: "warn", detail: `${titles.length} adet`, fix: "Sayfada tek bir <title> bırak." });
  const d = description?.length ?? 0;
  items.push(
    !description
      ? { key: "desc", label: "Meta açıklama", status: "bad", detail: "Yok", fix: "Aramada görünecek, tıklamaya ikna eden 70-160 karakterlik bir meta açıklama yaz." }
      : d < 70 || d > 160
        ? { key: "desc", label: "Meta açıklama", status: "warn", detail: `${d} karakter`, fix: d > 160 ? "160 karakterden uzun kısım kesilir; özü başa yaz." : "Kısa; sayfanın ne sunduğunu ve bir çağrı ekle (70-160 karakter)." }
        : { key: "desc", label: "Meta açıklama", status: "ok", detail: `${d} karakter` },
  );
  items.push(
    robots.includes("noindex")
      ? { key: "robots", label: "Arama motoru izni (robots)", status: "bad", detail: `meta robots: ${robots}`, fix: "Sayfa Google'da çıkmalıysa noindex'i kaldır." }
      : { key: "robots", label: "Arama motoru izni (robots)", status: "ok", detail: robots ? `meta robots: ${robots}` : "Engel yok" },
  );
  items.push(
    !canonical
      ? { key: "canonical", label: "Canonical adresi", status: "warn", detail: "Yok", fix: "Kopya içerik karışıklığını önlemek için sayfanın kendi adresini gösteren rel=canonical ekle." }
      : noSlash(canonical) !== noSlash(url)
        ? { key: "canonical", label: "Canonical adresi", status: "warn", detail: `Başka adresi gösteriyor: ${canonical}`, fix: "Bu sayfa kendi başına sıralanmalıysa canonical kendi adresini göstermeli." }
        : { key: "canonical", label: "Canonical adresi", status: "ok", detail: canonical },
  );
  items.push(
    !h1s.length
      ? { key: "h1", label: "H1 başlığı", status: "bad", detail: "Yok", fix: "Sayfanın ana konusunu söyleyen tek bir H1 ekle." }
      : h1s.length > 1
        ? { key: "h1", label: "H1 başlığı", status: "warn", detail: `${h1s.length} adet: “${h1s[0]}”…`, fix: "Tek H1 kullan; diğerlerini H2 yap." }
        : { key: "h1", label: "H1 başlığı", status: "ok", detail: `“${h1s[0]}”` },
  );
  const ogCount = [og.title, og.description, og.image].filter(Boolean).length;
  items.push(
    ogCount === 3
      ? { key: "og", label: "Sosyal paylaşım (Open Graph)", status: "ok", detail: "og:title, og:description ve og:image var" }
      : { key: "og", label: "Sosyal paylaşım (Open Graph)", status: "warn", detail: ogCount ? `Eksik: ${[!og.title && "og:title", !og.description && "og:description", !og.image && "og:image"].filter(Boolean).join(", ")}` : "Yok", fix: "WhatsApp, LinkedIn ve Facebook'ta düzgün önizleme için og:title, og:description ve og:image ekle." },
  );
  items.push(tw ? { key: "twitter", label: "X (Twitter) kartı", status: "ok", detail: tw } : { key: "twitter", label: "X (Twitter) kartı", status: "warn", detail: "Yok", fix: 'meta name="twitter:card" content="summary_large_image" ekle.' });
  items.push(viewport ? { key: "viewport", label: "Mobil uyum (viewport)", status: "ok", detail: viewport } : { key: "viewport", label: "Mobil uyum (viewport)", status: "bad", detail: "Yok", fix: 'meta name="viewport" content="width=device-width, initial-scale=1" ekle.' });
  items.push(lang ? { key: "lang", label: "Sayfa dili (html lang)", status: "ok", detail: lang } : { key: "lang", label: "Sayfa dili (html lang)", status: "warn", detail: "Yok", fix: '<html lang="tr"> ekle.' });
  items.push(schema ? { key: "schema", label: "Yapısal veri (JSON-LD)", status: "ok", detail: `${schema} blok` } : { key: "schema", label: "Yapısal veri (JSON-LD)", status: "warn", detail: "Yok", fix: "Organization, Product, Article ya da FAQPage gibi uygun şemayı ekle; zengin sonuç ve AI cevapları için yardımcı olur." });

  const score = Math.round((items.reduce((s, i) => s + (i.status === "ok" ? 1 : i.status === "warn" ? 0.5 : 0), 0) / items.length) * 100);
  return { url, title, description, ogImage: og.image, items, score };
}
