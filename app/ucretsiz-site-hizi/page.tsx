import type { Metadata } from "next";
import { speedReady } from "@/lib/tool-guides";
import SpeedChecker from "./SpeedChecker";
import ToolGuide, { ToolCrumb } from "@/components/ToolGuide";

export const metadata: Metadata = {
  title: "Ücretsiz Site Hızı Testi — Core Web Vitals | Epicsem",
  description: "Sitenin mobil ve masaüstü hızını, Google Core Web Vitals (LCP, INP, CLS) değerlerini ve sayfayı yavaşlatan nedenleri kayıt olmadan ücretsiz ölç.",
  alternates: { canonical: "/ucretsiz-site-hizi" },
};


export default function Page() {
  return (
    <>
      <ToolCrumb slug="hiz" />
      <SpeedChecker ready={speedReady()} />
      <ToolGuide slug="hiz" />
    </>
  );
}
