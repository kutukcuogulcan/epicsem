import type { Metadata } from "next";
import PricingPage from "@/components/marketing/PricingPage";

export const metadata: Metadata = {
  title: "Fiyatlar — SEO ve AI Görünürlüğü Paketleri | Epicsem",
  description: "Başlangıç 990 TL, Pro 2.490 TL, Ajans 5.990 TL / ay (KDV dahil). Google SEO araçları ve AI görünürlüğü bir arada. 7 gün ücretsiz dene, kart bilgisi gerekmez.",
  alternates: { canonical: "/pricing", languages: { tr: "/pricing", en: "/en/pricing" } },
};

export default function Pricing() {
  return <PricingPage lang="tr" />;
}
