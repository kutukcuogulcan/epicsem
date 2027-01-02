"use client";

import Link from "next/link";
import { useState } from "react";
import FAQSection from "@/components/FAQSection";
import FeatureCTA from "@/components/FeatureCTA";
import { COMPARE, money, PLANS, PRICES, yearly, type Lang } from "@/lib/pricing";

const T = {
  tr: {
    h1: "Fiyatlar",
    sub: "7 gün ücretsiz dene, kart bilgisi gerekmez. Her pakette Google SEO araçları ve ChatGPT, Gemini, Google AI Overviews görünürlük ölçümü bir arada. Fiyatlara KDV dahildir.",
    monthly: "Aylık",
    annual: "Yıllık",
    save: "2 ay bedava",
    perMonth: "/ay",
    billedYearly: (v: string) => `Yıllık ${v} olarak ödenir · KDV dahil`,
    billedMonthly: "Aylık ödenir · KDV dahil",
    cta: "7 gün ücretsiz dene",
    popular: "En çok tercih edilen",
    compare: "Paketleri karşılaştır",
    feature: "Özellik",
    faq: [
      { q: "Deneme nasıl işliyor?", a: "Siteni yazıp başlıyorsun; 7 gün boyunca kurulum, ölçüm ve yapılacaklar listesi açık. Kart bilgisi istemiyoruz. Süre dolunca projelerin ve sonuçların silinmez; devam etmek için bir paket seçersin." },
      { q: "AI ölçümü neden haftalık?", a: "ChatGPT, Gemini ve Google AI Overviews'a aynı soruları her hafta kelimesi kelimesine sorarak değişimi güvenilir izlersin; haftalık ölçüm maliyeti düşük tutar. Google sıraları ise her gün kontrol edilir." },
      { q: "Hangi AI motorları dahil?", a: "Tüm paketlerde ChatGPT, Gemini ve Google AI Overviews." },
      { q: "Klasik SEO araçları da var mı?", a: "Evet. Google sıra takibi, SERP analizi, rakip kıyaslama, harita sıra takibi, site denetimi, sayfa izleme, Search Console verisi ve meta/şema/alt metin üretici tüm paketlerde var. Rakiplerle yan yana görmek için karşılaştırma sayfasına bakabilirsin." },
      { q: "Fiyatlara KDV dahil mi?", a: "Evet, gösterilen tüm TL fiyatlara KDV dahildir." },
      { q: "Paketimi değiştirebilir miyim?", a: "Evet, istediğin zaman üst ya da alt pakete geçebilirsin." },
      { q: "Yıllık ödemede ne kazanırım?", a: "Yıllık ödemede 12 ay yerine 10 ay ödersin: 2 ay bedava." },
    ],
    ctaTitle: "ChatGPT seni mi öneriyor, rakibini mi? Bu hafta öğren.",
    ctaBody: "Siteni yaz; sorular, ilk ölçüm ve yapılacaklar listesi hazırlansın. 7 gün ücretsiz, kart bilgisi gerekmez.",
    ctaLabel: "Ücretsiz başla",
  },
  en: {
    h1: "Pricing",
    sub: "Try it free for 7 days, no credit card. Every plan measures weekly: the same questions, asked word for word, every week.",
    monthly: "Monthly",
    annual: "Annual",
    save: "2 months free",
    perMonth: "/mo",
    billedYearly: (v: string) => `Billed ${v} yearly`,
    billedMonthly: "Billed monthly",
    cta: "Start 7-day free trial",
    popular: "Most popular",
    compare: "Compare plans",
    feature: "Feature",
    faq: [
      { q: "How does the trial work?", a: "Enter your site and start; setup, measurement and the to-do list are open for 7 days. No credit card. When the trial ends your projects and results stay; pick a plan to continue." },
      { q: "Why weekly measurement?", a: "Asking the same questions word for word every week lets you track change reliably. Weekly measurement keeps costs low, which is why we're priced below daily-tracking tools." },
      { q: "Which AI engines are included?", a: "ChatGPT, Gemini and Google AI Overviews on every plan." },
      { q: "Can I change plans?", a: "Yes, upgrade or downgrade any time." },
      { q: "What do I save with annual billing?", a: "Pay for 10 months instead of 12: two months free." },
    ],
    ctaTitle: "Does ChatGPT recommend you or your competitor? Find out this week.",
    ctaBody: "Enter your site and get your questions, a first measurement and a to-do list. 7-day free trial, no credit card.",
    ctaLabel: "Start free",
  },
};

const Check = () => (
  <svg width="14" height="14" viewBox="0 0 12 12" fill="none" aria-hidden className="mt-0.5 shrink-0 text-accent">
    <path d="M2.5 6.5L4.5 8.5L9.5 3.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Fiyatlandırma: aylık/yıllık geçişi, üç paket, karşılaştırma tablosu ve SSS (TR /pricing, EN /en/pricing). */
export default function PricingPage({ lang }: { lang: Lang }) {
  const t = T[lang];
  const [annual, setAnnual] = useState(false);
  return (
    <div className="space-y-20 pb-8">
      <section className="mx-auto max-w-3xl space-y-5 pt-6 text-center">
        <h1 className="text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">{t.h1}</h1>
        <p className="mx-auto max-w-2xl text-base text-ink/60 sm:text-lg">{t.sub}</p>
        <div role="radiogroup" aria-label={`${t.monthly} / ${t.annual}`} className="inline-flex items-center gap-1 rounded-xl border border-border bg-panel p-1 text-sm">
          {[false, true].map((a) => (
            <button
              key={String(a)}
              type="button"
              role="radio"
              aria-checked={annual === a}
              onClick={() => setAnnual(a)}
              className={`rounded-lg px-4 py-1.5 font-medium transition-colors ${annual === a ? "bg-ink text-white" : "text-ink/60 hover:text-ink"}`}
            >
              {a ? t.annual : t.monthly}
              {a && <span className={`ml-1.5 text-xs ${annual ? "text-white/80" : "text-seo-ink"}`}>{t.save}</span>}
            </button>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {PLANS[lang].map((p) => {
          const m = PRICES[p.key][lang];
          const y = yearly(m);
          return (
            <div key={p.key} className={`relative flex flex-col rounded-3xl border bg-panel p-6 ${p.highlight ? "border-accent shadow-xl shadow-accent/10" : "border-border"}`}>
              {p.highlight && <span className="absolute -top-3 left-6 rounded-full bg-accent px-3 py-1 text-xs font-bold text-white">{t.popular}</span>}
              <h2 className="text-lg font-bold">{p.name}</h2>
              <p className="mt-1 min-h-[2.5rem] text-sm text-ink/60">{p.tagline}</p>
              <div className="mt-5 flex items-baseline gap-1">
                <span className="text-4xl font-extrabold tracking-tight tabular-nums">{money(annual ? y.perMonth : m, lang)}</span>
                <span className="text-sm text-ink/60">{t.perMonth}</span>
              </div>
              <p className="mt-1 h-5 text-xs text-ink/60">{annual ? t.billedYearly(money(y.total, lang)) : t.billedMonthly}</p>
              <Link
                href="/onboarding"
                className={`mt-5 rounded-xl px-4 py-2.5 text-center text-sm font-bold transition-opacity hover:opacity-90 ${p.highlight ? "bg-accent text-white" : "border border-border bg-panel text-ink"}`}
              >
                {t.cta}
              </Link>
              {p.inherits && <p className="mt-6 text-sm font-semibold text-ink">{p.inherits}</p>}
              <ul className={`${p.inherits ? "mt-3" : "mt-6"} space-y-2.5 text-sm text-ink/75`}>
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Check />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>

      <section className="space-y-6">
        <h2 className="text-center text-2xl font-extrabold tracking-tight sm:text-3xl">{t.compare}</h2>
        <div className="overflow-x-auto rounded-2xl border border-border bg-panel">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="px-4 py-3 font-medium text-ink/60">{t.feature}</th>
                {PLANS[lang].map((p) => (
                  <th key={p.key} className="px-4 py-3 text-center font-bold">{p.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPARE[lang].map(([name, ...cells]) => (
                <tr key={name} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 text-ink/75">{name}</td>
                  {cells.map((c, i) => (
                    <td key={i} className="px-4 py-3 text-center tabular-nums">
                      {c === true ? <span className="inline-flex justify-center"><Check /><span className="sr-only">✓</span></span> : c === false ? <span className="text-ink/30" aria-label="—">—</span> : c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <FAQSection items={t.faq} lang={lang} />

      <FeatureCTA title={t.ctaTitle} body={t.ctaBody} cta={{ href: "/onboarding", label: t.ctaLabel }} />
    </div>
  );
}
