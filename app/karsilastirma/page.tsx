import type { Metadata } from "next";
import Link from "next/link";
import { CARD } from "@/components/ui";
import { PRICES, money } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Epicsem, Seoyen, Semust ve Semrush karşılaştırması (2026) | Epicsem",
  description: "Türkiye'deki SEO araçlarını fiyat, deneme, AI görünürlüğü, sıra takibi ve site denetimi açısından karşılaştırdık. Fiyatlar her firmanın kendi sayfasından, tarihli.",
  alternates: { canonical: "/karsilastirma" },
};

// Rakip bilgileri her firmanın kendi fiyat sayfasından, bu tarihte okundu. Değiştiğinde tarihi ve hücreleri birlikte güncelle.
const CHECKED = "19 Aralık 2026";
const TOOLS = ["Epicsem", "Seoyen", "Semust", "Semrush"] as const;
const SOURCES: Record<(typeof TOOLS)[number], string | null> = {
  Epicsem: null,
  Seoyen: "https://seoyen.com/fiyatlar/",
  Semust: "https://semust.com/fiyatlar",
  Semrush: "https://www.semrush.com/prices/",
};

const ROWS: [string, string, string, string, string][] = [
  ["En düşük ücretli paket", `${money(PRICES.starter.tr, "tr")} / ay, KDV dahil`, "1.299 ₺ / ay (yıllıkta 1.039 ₺), KDV dahil. 1 Ocak 2027'den itibaren 1.899 ₺", "650 TL / ay", "$139 / ay (yıllıkta $117,33 / ay)"],
  ["Para birimi", "TL", "TL", "TL", "USD (Türkçe sayfada da dolar)"],
  ["Deneme", "7 gün ücretsiz, kart gerekmez", "7 gün 50 ₺, kartla başlar", "Ücretsiz plan, 14 gün, kart gerekmez", "7 gün ücretsiz deneme; ayrıca kart istemeyen ücretsiz plan (1 demo proje)"],
  ["ChatGPT, Claude, Gemini'de marka görünürlüğü", "Var: 3 motor, haftalık ölçüm, rakip ve kaynak analizi", "Var: aylık 100 AI görünürlük sorgusu (Bireysel)", "Fiyat sayfasında görmedik", "Var: pakette özel prompt takibi; ayrı AI Visibility paketi $99 / ay (yıllık)"],
  ["Google AI Özeti takibi", "Var", "Var (300 kelime, Bireysel)", "Var", "AI Search özellikleri pakete dahil"],
  ["Google sıra takibi", "Var: günlük, düşüş uyarısı ve nedeni", "Var (300 kelime, Bireysel)", "Var (250 kelime, Başlangıç)", "Var (500 kelime, SEO paketi)"],
  ["Harita (yerel) sıra takibi", "Var: ızgara tarama, haftalık", "Var", "Var", "Fiyat sayfasında görmedik"],
  ["Site denetimi", "Var: SEO ve AI botu erişimi, hazır düzeltmeler", "Var (245 kontrol)", "Var (30+ kontrol)", "Var"],
  ["Meta, şema, alt metin üretimi", "Var", "Var", "Var (AI içerik üretimi)", "Fiyat sayfasında görmedik"],
  ["Müşteri raporu (PDF, paylaşım linki)", "Var; Ajans paketinde kendi adınla", "Var; beyaz etiket Pro ve üstünde", "Var (rapor oluşturucu)", "Var"],
  ["Türkçe arayüz ve destek", "Var", "Var (e-posta, form)", "Var", "Türkçe arayüz var"],
];

const FIT: { name: string; body: string }[] = [
  { name: "Epicsem", body: "Markanın ChatGPT, Claude ve Gemini cevaplarında nerede durduğunu Google sıralarıyla birlikte tek panelde görmek isteyen işletme ve ajanslar için. Kart bilgisi istemeden denenir." },
  { name: "Seoyen", body: "Çok sayıda klasik SEO aracını (50+) ve yüksek kelime kotasını TL ile tek pakette isteyenler için. Deneme kartla başlar." },
  { name: "Semust", body: "Düşük giriş fiyatı, ücretsiz plan ve Google Ads araçlarını da aynı yerde isteyenler için." },
  { name: "Semrush", body: "Küresel veri tabanı ve geniş backlink, rakip trafik verisi gerekenler için. Fiyatı dolar bazlı." },
];

export default function Page() {
  return (
    <div className="mx-auto max-w-6xl px-5 pb-20 pt-14">
      <div className="mx-auto max-w-3xl text-center">
        <span className="inline-flex rounded-full bg-accent/10 px-3 py-1 text-xs font-medium text-accent">Karşılaştırma · {CHECKED}</span>
        <h1 className="mt-4 text-[32px] font-semibold leading-tight tracking-tight text-ink md:text-[42px]">Epicsem, Seoyen, Semust ve Semrush karşılaştırması</h1>
        <p className="mt-3 text-[15px] text-sub">
          Türkiye&apos;de kullanılan dört SEO aracını fiyat, deneme, AI görünürlüğü ve klasik SEO özellikleri açısından yan yana koyduk. Rakip bilgileri {CHECKED} tarihinde her firmanın kendi fiyat sayfasından alındı; o tarihten sonra değişmiş olabilir.
        </p>
      </div>

      <div className={`${CARD} mt-10 overflow-x-auto`}>
        <table className="w-full min-w-[820px] text-left text-[13px]">
          <caption className="sr-only">Araç karşılaştırma tablosu</caption>
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="w-52 px-4 py-3 font-medium text-sub">Özellik</th>
              {TOOLS.map((t) => (
                <th key={t} scope="col" className={`px-4 py-3 text-sm font-semibold ${t === "Epicsem" ? "bg-accent/[0.05] text-accent" : "text-ink"}`}>
                  {t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([label, ...cells]) => (
              <tr key={label} className="border-b border-border last:border-0 align-top">
                <th scope="row" className="px-4 py-3 font-medium text-ink">{label}</th>
                {cells.map((c, i) => (
                  <td key={TOOLS[i]} className={`px-4 py-3 ${i === 0 ? "bg-accent/[0.05] text-ink" : "text-sub"}`}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-sub">
        Kaynaklar:{" "}
        {TOOLS.filter((t) => SOURCES[t]).map((t, i) => (
          <span key={t}>
            {i > 0 && " · "}
            <a href={SOURCES[t]!} target="_blank" rel="noopener noreferrer nofollow" className="underline hover:text-accent">{t} fiyatlar</a>
          </span>
        ))}
        {" · "}
        <Link href="/pricing" className="underline hover:text-accent">Epicsem fiyatlar</Link>. &quot;Görmedik&quot;, o özelliğin olmadığı değil, fiyat sayfasında yazmadığı anlamına gelir. Markalar sahiplerine aittir.
      </p>

      <h2 className="mt-14 text-xl font-semibold">Hangisi kime uygun?</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {FIT.map((f) => (
          <div key={f.name} className={`${CARD} p-5 ${f.name === "Epicsem" ? "border-accent/40" : ""}`}>
            <h3 className="text-sm font-semibold">{f.name}</h3>
            <p className="mt-1 text-[13px] leading-6 text-sub">{f.body}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 flex flex-col items-center gap-4 rounded-2xl border border-[#BDB4FF] bg-accent/[0.04] p-6 text-center md:flex-row md:text-left">
        <div className="flex-1">
          <h2 className="text-base font-semibold">Kendi siteninle dene</h2>
          <p className="mt-1 text-[13px] text-sub">7 gün ücretsiz, kart bilgisi gerekmez. Önce kayıt olmadan sıranı ya da AI hazırlığını da ölçebilirsin.</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Link href="/ucretsiz-sira-bulucu" className="inline-flex h-11 items-center rounded-[12px] border border-border bg-panel px-5 text-sm font-medium hover:border-accent/40">Ücretsiz sıra bulucu</Link>
          <Link href="/login?next=/onboarding" className="inline-flex h-11 items-center rounded-[12px] bg-accent px-5 text-sm font-medium text-white hover:opacity-90">Ücretsiz başla →</Link>
        </div>
      </div>
    </div>
  );
}
