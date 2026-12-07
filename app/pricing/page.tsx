import type { Metadata } from "next";
import PricingPage from "@/components/marketing/PricingPage";

export const metadata: Metadata = {
  title: "Fiyatlar — Epicsem",
  description: "Başlangıç 1.990 TL, Pro 4.990 TL, Ajans 11.990 TL / ay. 7 gün ücretsiz dene, kart bilgisi gerekmez.",
  alternates: { canonical: "/pricing", languages: { tr: "/pricing", en: "/en/pricing" } },
};

export default function Pricing() {
  return <PricingPage lang="tr" />;
}
