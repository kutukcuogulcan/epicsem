/**
 * Fiyat sayfasının verisi (TR ve EN). Kotalar lib/plans.ts PLAN_LIMITS ile eşleşir.
 * Yıllık ödeme: 2 ay bedava (yıllık = aylık × 10).
 * shortcut: soru sayısı paket bazında sınırlanmıyor (izleme seti proje başına en fazla 20); proje sayısı ve aylık sorgu kotası sınırlı.
 */

export type Lang = "tr" | "en";
export type PlanKey = "starter" | "pro" | "agency";

export const PRICES: Record<PlanKey, { tr: number; en: number }> = {
  // TR fiyatlar KDV dahil. 2.1.2027: paket tam kullanılsa bile müşteri başı ≥1.600 TL kâr (cloro maliyeti, kur 51,84, %3 komisyon).
  starter: { tr: 2990, en: 49 },
  pro: { tr: 5190, en: 129 },
  agency: { tr: 9290, en: 299 },
};

/** Para birimiyle yazım: 1.490 TL / $39. */
export function money(v: number, lang: Lang): string {
  return lang === "tr" ? `${v.toLocaleString("tr-TR")} TL` : `$${v.toLocaleString("en-US")}`;
}

/** Yıllık toplam (2 ay bedava) ve aylık karşılığı (aşağı yuvarlı). */
export function yearly(monthly: number): { total: number; perMonth: number } {
  return { total: monthly * 10, perMonth: Math.floor((monthly * 10) / 12) };
}

export const PLANS: Record<Lang, { key: PlanKey; name: string; tagline: string; highlight?: boolean; inherits?: string; features: string[] }[]> = {
  tr: [
    { key: "starter", name: "Başlangıç", tagline: "Tek marka için Google SEO ve AI görünürlüğü", features: ["Google sıra takibinde 100 kelime (günlük)", "ChatGPT, Gemini ve Google AI Overviews'ta 50 soru, haftalık ölçüm", "Ayda 50 SERP analizi", "Site denetimi (100 sayfa), 5 sayfa izleme", "Ayda 5 yazı, 10 sayfa analizi, 20 sayfaya meta/şema/alt metin", "1 proje, 3 rakip", "Sınırsız kelime araştırması, zorluk ve trendler", "Search Console, backlink, SERP sensörü, rakip kıyaslama", "Yapılacaklar listesi, marka algısı ve çekinceler", "Aylık PDF rapor", "Google AI özetinde 50 kelime (yakında)"] },
    { key: "pro", name: "Pro", tagline: "Birden çok marka ya da ürün hattı yöneten ekipler için", highlight: true, inherits: "Başlangıç'taki her şey, artı:", features: ["Google sıra takibinde 300 kelime", "150 soru, haftalık ölçüm", "Ayda 150 SERP analizi", "Site denetiminde 500 sayfa, 20 sayfa izleme", "Ayda 30 yazı, 50 sayfa analizi, 100 sayfaya meta/şema/alt metin", "3 proje, proje başına 5 rakip", "Paylaşılan rapor (PDF, Markdown, link)", "Google AI özetinde 150 kelime (yakında)"] },
    { key: "agency", name: "Ajans", tagline: "Müşterileri için SEO ve AI görünürlüğü yöneten ajanslar için", inherits: "Pro'daki her şey, artı:", features: ["Google sıra takibinde 600 kelime", "300 soru, haftalık ölçüm", "Ayda 400 SERP analizi", "Site denetiminde 2.000 sayfa, 100 sayfa izleme", "Ayda 100 yazı, 150 sayfa analizi, 300 sayfaya meta/şema/alt metin", "10 proje, proje başına 10 rakip", "Kendi ajans adınla rapor", "Google AI özetinde 300 kelime (yakında)"] },
  ],
  en: [
    { key: "starter", name: "Starter", tagline: "For one brand getting started with AI visibility", features: ["50 questions, measured weekly", "ChatGPT, Gemini and Google AI Overviews", "1 project", "5 articles a month", "To-do list and dated plan", "Brand perception and objections", "50 keywords in Google AI Overviews (coming soon)", "Traffic from AI (coming soon)"] },
    { key: "pro", name: "Pro", tagline: "For teams managing several brands or product lines", highlight: true, inherits: "Everything in Starter, plus:", features: ["150 questions, measured weekly", "150 keywords in Google AI Overviews (coming soon)", "3 projects", "30 articles a month", "Shared reports (PDF, Markdown, link)"] },
    { key: "agency", name: "Agency", tagline: "For agencies running AI visibility for clients", inherits: "Everything in Pro, plus:", features: ["300 questions, measured weekly", "300 keywords in Google AI Overviews (coming soon)", "10 projects", "100 articles a month", "Reports under your agency's name"] },
  ],
};

/** Karşılaştırma tablosu: [satır adı, Başlangıç, Pro, Ajans]; true = var, false = yok, metin = değer. */
// shortcut: "yakında" etiketleri elle; AI özeti SerpApi ile Türkçe aramada doğrulanınca ve GOOGLE_SERVICE_ACCOUNT_JSON gelince kaldır.
export const COMPARE: Record<Lang, [string, string | boolean, string | boolean, string | boolean][]> = {
  tr: [
    ["Google sıra takibi (günlük, kelime)", "100", "300", "600"],
    ["Sıra düşüş uyarısı ve nedeni", true, true, true],
    ["SERP analizi (aylık)", "50", "150", "400"],
    ["Kelime araştırması, zorluk, trendler", "Sınırsız", "Sınırsız", "Sınırsız"],
    ["SERP sensörü ve rakip kıyaslama", true, true, true],
    ["Harita sıra takibi (arama / ay)", "40", "120", "300"],
    ["Site denetimi (sayfa / tarama)", "100", "500", "2.000"],
    ["Sayfa izleme (sayfa)", "5", "20", "100"],
    ["Meta, şema, alt metin üretici (sayfa / ay)", "20", "100", "300"],
    ["Sayfa analizi (aylık)", "10", "50", "150"],
    ["Search Console verisi (Google Trafiği)", true, true, true],
    ["Backlinkler", true, true, true],
    ["Takip edilen soru (AI görünürlüğü)", "50", "150", "300"],
    ["Ölçüm sıklığı", "Haftalık", "Haftalık", "Haftalık"],
    ["AI motorları", "3", "3", "3"],
    ["Proje", "1", "3", "10"],
    ["Proje başına rakip", "3", "5", "10"],
    ["Yazı (aylık)", "5", "30", "100"],
    ["Google AI özeti takibi (kelime) · yakında", "50", "150", "300"],
    ["AI'dan gelen trafik (GA4 + Search Console) · yakında", true, true, true],
    ["Rakip karşılaştırması ve kaynaklar", true, true, true],
    ["Yapılacaklar listesi, tarihli plan", true, true, true],
    ["Sayfa düzeltmeleri", true, true, true],
    ["Tazelik ve dış kaynak işleri", true, true, true],
    ["Marka algısı ve çekinceler", true, true, true],
    ["\"Rakip seni geçti\" uyarısı", true, true, true],
    ["Paylaşılan rapor", false, true, true],
    ["Kendi ajans adınla rapor", false, false, true],
  ],
  en: [
    ["Questions tracked", "50", "150", "300"],
    ["Measurement", "Weekly", "Weekly", "Weekly"],
    ["AI engines", "3", "3", "3"],
    ["Projects", "1", "3", "10"],
    ["Articles (monthly)", "5", "30", "100"],
    ["Google AI Overviews tracking (keywords) · coming soon", "50", "150", "300"],
    ["Traffic from AI (GA4 + Search Console) · coming soon", true, true, true],
    ["Competitor comparison and sources", true, true, true],
    ["To-do list, dated plan", true, true, true],
    ["Page fixes", true, true, true],
    ["Freshness and third-party source tasks", true, true, true],
    ["Brand perception and objections", true, true, true],
    ["\"A competitor overtook you\" alerts", true, true, true],
    ["Shared reports", false, true, true],
    ["Reports under your agency's name", false, false, true],
  ],
};
