/**
 * Proje "Pazar/ülke" alanı (serbest metin: "Türkiye", "Almanya", "DE", "Germany"…) → ölçüm ülkesi.
 * GEO/AIO ölçümünde web aramasının hangi ülkeden ve hangi dilde yapılacağını belirler.
 * Ülke listesi lib/country-map.ts'ten; konum kodu = Google/DataForSEO ülke kodu (2000 + ISO sayısal kod).
 */
import { TARGET_MARKET_COUNTRIES, countryCodeFromName } from "./country-map";

export interface Country {
  iso: string;
  name: string;
  location: number;
  language: string;
}

// Ülkenin ana dili (DataForSEO language_code); listede yoksa İngilizce.
const LANG: Record<string, string> = {
  tr: "tr", de: "de", at: "de", ch: "de", fr: "fr", be: "fr", nl: "nl", it: "it", es: "es", mx: "es", pt: "pt", br: "pt",
  gr: "el", ru: "ru", ua: "uk", pl: "pl", ro: "ro", bg: "bg", se: "sv", no: "no", dk: "da", fi: "fi", cz: "cs", hu: "hu",
  az: "az", ae: "ar", sa: "ar", qa: "ar", kw: "ar", eg: "ar", iq: "ar", il: "he", ir: "fa", cn: "zh-CN", jp: "ja", kr: "ko",
};

export const COUNTRIES: Country[] = TARGET_MARKET_COUNTRIES.map((c) => ({
  iso: c.code.toUpperCase(),
  name: c.nameTr,
  location: 2000 + Number(c.isoNumericId),
  language: LANG[c.code] ?? "en",
}));

// Proje ayarına İngilizce ya da kısaltma yazılmış olabilir.
const ALIASES: Record<string, string> = {
  turkiye: "tr", turkey: "tr", abd: "us", usa: "us", "united states": "us", amerika: "us", uk: "gb", ingiltere: "gb",
  "united kingdom": "gb", germany: "de", deutschland: "de", france: "fr", netherlands: "nl", azerbaijan: "az",
  bae: "ae", uae: "ae", "united arab emirates": "ae", "saudi arabia": "sa",
};

/** Bilinmeyen/boş değer Türkiye'ye düşer (ürünün varsayılan pazarı). */
export function countryOf(v?: string | null): Country {
  const k = (v ?? "").trim().toLocaleLowerCase("tr");
  const code = ALIASES[k] ?? countryCodeFromName(k) ?? k;
  return COUNTRIES.find((c) => c.iso.toLowerCase() === code) ?? COUNTRIES[0];
}
