import type { Metadata } from "next";
import SpeedChecker from "./SpeedChecker";
import ToolGuide from "@/components/ToolGuide";

export const metadata: Metadata = {
  title: "Ücretsiz Site Hızı Testi — Core Web Vitals ve hız puanı | Epicsem",
  description: "Sitenin mobil ve masaüstü hızını, Google Core Web Vitals (LCP, INP, CLS) değerlerini ve sayfayı yavaşlatan nedenleri kayıt olmadan ücretsiz ölç.",
  alternates: { canonical: "/ucretsiz-site-hizi" },
};


export default function Page() {
  return (
    <>
      <SpeedChecker />
      <ToolGuide slug="hiz" />
    </>
  );
}
