import type { Metadata } from "next";
import RobotsChecker from "./RobotsChecker";
import ToolGuide from "@/components/ToolGuide";

export const metadata: Metadata = {
  title: "robots.txt AI Botu Kontrolü — Ücretsiz | Epicsem",
  description: "robots.txt dosyan ChatGPT, Claude, Perplexity ve Google botlarını engelliyor mu? Kayıt olmadan ücretsiz kontrol et, düzeltme satırlarını kopyala.",
  alternates: { canonical: "/ucretsiz-robots-kontrol" },
};

export default function Page() {
  return (
    <>
      <RobotsChecker />
      <ToolGuide slug="robots" />
    </>
  );
}
