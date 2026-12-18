/** Meta başlık/açıklama, JSON-LD şema ve görsel alt metni üretici: istem ve çıktı doğrulaması (saf, test edilebilir). */

export interface GenPage {
  url: string;
  title: string | null;
  metaDescription: string | null;
  h1s: string[];
  images: { src: string; alt: string | null }[];
  existingSchemaTypes: string[];
  bodyText: string;
}

export interface GenResult {
  url: string;
  title: { current: string | null; suggested: string };
  metaDescription: { current: string | null; suggested: string };
  schemaType: string | null;
  schema: Record<string, unknown> | null;
  existingSchemaTypes: string[];
  alts: { src: string; alt: string }[];
  imagesMissingAlt: number;
}

export const TITLE_MAX = 60;
export const META_MAX = 160;

/** Kelimeyi bölmeden kısalt. */
export function clip(s: string, max: number): string {
  const t = s.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const sp = cut.lastIndexOf(" ");
  return (sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,;:–-]+$/, "");
}

export function buildGenPrompt(p: GenPage): string {
  const missing = p.images.filter((i) => !i.alt?.trim()).slice(0, 15);
  return [
    "Sen Türkçe teknik SEO uzmanısın. Aşağıda GERÇEK bir sayfadan çıkarılmış içerik var. Yalnızca bu içeriğe dayan; sayfada olmayan fiyat, adres, telefon, puan, tarih UYDURMA. Bilmediğin alanı şemaya hiç koyma ya da değerine \"[NEEDS: …]\" yaz.",
    `URL: ${p.url}`,
    `Mevcut title: ${p.title ?? "(yok)"}`,
    `Mevcut meta description: ${p.metaDescription ?? "(yok)"}`,
    `H1: ${p.h1s.join(" | ") || "(yok)"}`,
    `Sayfada olan şema türleri: ${p.existingSchemaTypes.join(", ") || "(yok)"}`,
    `Alt metni olmayan görseller: ${JSON.stringify(missing.map((i) => i.src))}`,
    `Sayfa metni (kısaltılmış):\n${p.bodyText.slice(0, 6000)}`,
    "",
    "Görev:",
    `1) title: en fazla ${TITLE_MAX} karakter, ana konuyu başta söyleyen, tıklatan bir başlık.`,
    `2) metaDescription: 120–${META_MAX} karakter, sayfanın gerçekten verdiği şeyi söyleyen, eyleme çağıran açıklama.`,
    "3) schema: sayfa türüne en uygun TEK schema.org JSON-LD nesnesi (Article, Product, LocalBusiness, Organization, Service, FAQPage, BreadcrumbList… sayfada görünür SSS varsa FAQPage). @context ve @type olsun. Sayfada zaten aynı tür varsa, onu düzeltilmiş hâliyle ver.",
    "4) alts: yukarıdaki her görsel için dosya adı ve sayfa bağlamından çıkarılan kısa (≤125 karakter), betimleyici Türkçe alt metni. Süs görseli gibi duruyorsa alt: \"\" ver.",
    "",
    'Yalnızca tek bir JSON nesnesi döndür: {"title":"…","metaDescription":"…","schema":{…},"alts":[{"src":"…","alt":"…"}]}',
  ].join("\n");
}

/** Model çıktısını sınırlar: uzunluklar, yalnızca sayfadaki alt'sız görseller, geçerli şema nesnesi. */
export function normalizeGen(parsed: any, p: GenPage): GenResult {
  const missing = p.images.filter((i) => !i.alt?.trim());
  const allowed = new Set(missing.map((i) => i.src));
  const seen = new Set<string>();
  const alts = (Array.isArray(parsed?.alts) ? parsed.alts : [])
    .filter((a: any) => a && typeof a.src === "string" && allowed.has(a.src) && typeof a.alt === "string" && !seen.has(a.src) && seen.add(a.src))
    .map((a: any) => ({ src: a.src, alt: clip(a.alt, 125) }));
  const s = parsed?.schema;
  const schema = s && typeof s === "object" && !Array.isArray(s) && typeof s["@type"] === "string" ? { "@context": "https://schema.org", ...s } : null;
  return {
    url: p.url,
    title: { current: p.title, suggested: clip(String(parsed?.title ?? ""), TITLE_MAX) },
    metaDescription: { current: p.metaDescription, suggested: clip(String(parsed?.metaDescription ?? ""), META_MAX) },
    schemaType: schema ? String(schema["@type"]) : null,
    schema,
    existingSchemaTypes: p.existingSchemaTypes,
    alts,
    imagesMissingAlt: missing.length,
  };
}
