import type { Metadata } from "next";
import PricingPage from "@/components/marketing/PricingPage";
import { PLANS, PRICES } from "@/lib/pricing";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Fiyatlar — SEO ve AI Görünürlüğü Paketleri | Epicsem",
  description: "Başlangıç 2.990 TL, Pro 5.190 TL, Ajans 9.290 TL / ay (KDV dahil). Google SEO araçları ve AI görünürlüğü bir arada. 7 gün ücretsiz dene, kart bilgisi gerekmez.",
  alternates: { canonical: "/pricing", languages: { tr: "/pricing", en: "/en/pricing" } },
};

// Sayfadaki fiyatların aynısı (lib/pricing.ts); aylık, KDV dahil.
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Epicsem",
  url: SITE_URL,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  inLanguage: "tr",
  offers: PLANS.tr.map((p) => ({
    "@type": "Offer",
    name: p.name,
    description: p.tagline,
    price: String(PRICES[p.key].tr),
    priceCurrency: "TRY",
    url: `${SITE_URL}/pricing`,
    priceSpecification: { "@type": "UnitPriceSpecification", price: String(PRICES[p.key].tr), priceCurrency: "TRY", billingDuration: "P1M", valueAddedTaxIncluded: true },
  })),
};

export default function Pricing() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PricingPage lang="tr" />
    </>
  );
}
