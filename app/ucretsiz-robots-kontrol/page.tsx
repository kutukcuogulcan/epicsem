import type { Metadata } from "next";
import RobotsChecker from "./RobotsChecker";

export const metadata: Metadata = {
  title: "Ücretsiz robots.txt ve AI Botu Kontrolü — ChatGPT, Claude, Perplexity sitene girebiliyor mu? | Epicsem",
  description: "robots.txt dosyanın ChatGPT, Claude, Perplexity, Gemini ve Google botlarını engelleyip engellemediğini kayıt olmadan ücretsiz kontrol et; düzeltme satırlarını kopyala.",
  alternates: { canonical: "/ucretsiz-robots-kontrol" },
};

export default function Page() {
  return <RobotsChecker />;
}
