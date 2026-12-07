import type { Metadata } from "next";
import PricingPage from "@/components/marketing/PricingPage";

export const metadata: Metadata = {
  title: "Pricing — Epicsem",
  description: "Starter $39, Pro $99, Agency $249 / month. 7-day free trial, no credit card.",
  alternates: { canonical: "/en/pricing", languages: { tr: "/pricing", en: "/en/pricing" } },
};

export default function PricingEn() {
  return <PricingPage lang="en" />;
}
