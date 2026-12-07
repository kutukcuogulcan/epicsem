import type { Metadata } from "next";
import PricingPage from "@/components/marketing/PricingPage";

export const metadata: Metadata = {
  title: "Pricing — Epicsem",
  description: "Starter $49, Pro $129, Agency $299 / month. 7-day free trial, no credit card.",
  alternates: { canonical: "/en/pricing", languages: { tr: "/pricing", en: "/en/pricing" } },
};

export default function PricingEn() {
  return <PricingPage lang="en" />;
}
