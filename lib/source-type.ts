import type { SourceDomainType } from "../types";
// Pazar yeri / fiyat karşılaştırma / mağaza: bilinen siteler ya da adres sinyalleri (alan adında shop/store/market,
// atıf adresinde sepet/ürün sayfası). shortcut: adı ve adresi mağaza olduğunu belli etmeyen pet/kozmetik
// mağazaları Kurumsal kalır; elle tip değiştirme (Kart §8) gelince düzelir.
const RETAIL_DOMAINS = ["trendyol.com", "hepsiburada.com", "n11.com", "amazon.com.tr", "amazon.com", "akakce.com", "cimri.com", "epey.com", "ciceksepeti.com", "pazarama.com", "migros.com.tr", "getir.com", "a101.com.tr", "teknosa.com", "mediamarkt.com.tr", "vatanbilgisayar.com", "boyner.com.tr", "gittigidiyor.com", "ebay.com", "etsy.com", "aliexpress.com", "temu.com", "walmart.com"];
export function isRetailSource(domain: string, urls: string[]): boolean {
  const d = domain.replace(/^www\./i, "").toLowerCase();
  if (RETAIL_DOMAINS.some((r) => d === r || d.endsWith("." + r))) return true;
  if (/(shop|store|magaza|mağaza|sepet|market(?!ing))/.test(d.split(".")[0])) return true; // "marketing" ajansları değil
  // "fiyat" sinyal değil: ekspertiz/kasko fiyat sayfaları ve fiyat rehberi blogları mağaza değil.
  const sig = urls.filter((u) => /(sepet|\/urun\/|\/ürün\/|\/product\/|-p-\d|\/p\/\d|add-to-cart)/i.test(u)).length;
  return urls.length > 0 && sig * 2 >= urls.length;
}

// Domains that are almost always user-generated content platforms rather than
// brand-owned or editorial sources — mirrors the "UGC" bucket in Peec-style dashboards.
const UGC_DOMAINS = ["reddit.com", "youtube.com", "quora.com", "medium.com", "x.com", "twitter.com", "facebook.com", "instagram.com", "tiktok.com", "ekşisözlük.com", "eksisozluk.com"];
// Encyclopedic/dictionary-style reference sources — distinct from official institutions (below).
const REFERENCE_HINTS = ["wikipedia.org", "britannica.com", "sozluk.gov.tr"];
// Public-sector / official-institution domains — Kart §8's "Kamu/Kurum", kept separate from the
// encyclopedic "Referans" bucket per the spec's 8-category split.
// .org.tr kamu kurumları da var (TSE, BDDK, TOBB): .gov.tr değiller ama resmi kaynak.
const GOVERNMENT_HINTS = [".gov", ".gov.tr", ".edu", ".edu.tr", ".mil", ".mil.tr", ".bel.tr", ".k12.tr", ".pol.tr", ".tsk.tr", "tse.org.tr", "bddk.org.tr", "tobb.org.tr"];
// A deliberately small, known-incomplete list of recognizable news/media outlets (TR + EN) —
// "Editoryal" per Kart §8. Anything not on this list falls through to "Kurumsal"/"Diğer" below;
// this is a heuristic seed list, not a verified classification — a manual-override UI (also
// called for in §8) is still pending, so treat any Editoryal/Kurumsal split as a starting point.
const EDITORIAL_HINTS = [
  "hurriyet.com.tr", "milliyet.com.tr", "sabah.com.tr", "ntv.com.tr", "cnnturk.com", "sozcu.com.tr",
  "haberturk.com", "cumhuriyet.com.tr", "webtekno.com", "donanimhaber.com", "shiftdelete.net",
  "onedio.com", "mynet.com", "aa.com.tr", "dha.com.tr", "iha.com.tr", "t24.com.tr", "bianet.org", "dunya.com",
  "ekonomim.com", "bloomberght.com", "posta.com.tr", "star.com.tr", "takvim.com.tr", "yenisafak.com", "aksam.com.tr",
  "odatv.com", "indyturk.com", "euronews.com", "reuters.com", "theguardian.com", "cnn.com", "wsj.com", "ft.com",
  "businessinsider.com", "huffpost.com",
  "forbes.com", "techcrunch.com", "nytimes.com", "bbc.com", "theverge.com", "wired.com", "bloomberg.com",
];

/** Domain-type taxonomy — Kart: Overview/Domain/URL metrics spec §8 ("Domain tipi: Biz, Rakip,
 * Kurumsal, Editoryal, Kamu/Kurum, UGC, Referans, Diğer"). "Kurumsal" is the default bucket for a
 * citation that isn't UGC/Reference/Government/Editorial/You/Competitor — most real-world sources
 * cited by AI answers that aren't big-name media ARE some other organization's own site (a
 * supplier, a review platform, a local business) rather than genuine miscellany, so that's the
 * more useful default than lumping everything into "Diğer". The spec also calls for a manual
 * override ("Kullanıcı her ikisini de elle değiştirebilir") — not yet built; flagged as pending. */
export function classifyDomain(domain: string, brandDomain: string, competitorDomains: string[]): SourceDomainType {
  const clean = domain.replace(/^www\./i, "");
  const own = brandDomain.replace(/^www\./i, "");
  // Alt alan adları da sahibine aittir (vetcenter.purina.com.tr → Sen).
  const sameSite = (d: string) => !!d && (clean === d || clean.endsWith("." + d));
  if (sameSite(own)) return "You";
  if (competitorDomains.some((c) => sameSite(c.replace(/^www\./i, "")))) return "Competitor";
  if (GOVERNMENT_HINTS.some((g) => clean.endsWith(g))) return "Government";
  if (REFERENCE_HINTS.some((r) => clean.endsWith(r))) return "Reference";
  if (UGC_DOMAINS.some((u) => clean.endsWith(u))) return "UGC";
  if (EDITORIAL_HINTS.some((e) => clean.endsWith(e))) return "Editorial";
  if (/(haber|gazete|news|dergi|magazin|blog)/.test(clean.split(".")[0])) return "Editorial"; // listede olmayan haber/dergi/blog siteleri (otobanhaber.com.tr)
  if (!clean || clean.length < 3) return "Other";
  return "Corporate";
}

/** Kayıtlı (eski testte hesaplanmış) türü, sınıflandırma listesi büyüdükçe günceller: yalnızca Kurumsal → Editoryal/Kamu/Referans/UGC.
 * Sen/Rakip/E-ticaret kararlarına dokunmaz (onlar test anındaki marka ve rakip listesine bağlı). */
export function refineStoredType(domain: string, stored: SourceDomainType): SourceDomainType {
  if (stored !== "Corporate") return stored;
  const t = classifyDomain(domain, "", []);
  return t === "Corporate" || t === "Other" ? stored : t;
}
