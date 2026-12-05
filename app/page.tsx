import type { Metadata } from "next";
import HomePage from "@/components/marketing/HomePage";

export const metadata: Metadata = {
  title: "Epicsem — ChatGPT seni mi öneriyor, rakibini mi?",
  description: "Müşterilerinin sorduğu soruları her hafta ChatGPT, Claude ve Gemini'ye sor. Kim öneriliyor, hangi site kaynak gösteriliyor gör ve sıradaki işini al.",
  alternates: { canonical: "/", languages: { tr: "/", en: "/en" } },
};

export default function Home() {
  return <HomePage lang="tr" />;
}
