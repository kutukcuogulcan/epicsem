import type { Metadata } from "next";
import RankFinder from "./RankFinder";
import ToolGuide from "@/components/ToolGuide";

export const metadata: Metadata = {
  title: "Ücretsiz Google Sıra Bulucu — Siten kaçıncı sırada? | Epicsem",
  description: "Sitenin bir anahtar kelimede Google Türkiye'de kaçıncı sırada olduğunu kayıt olmadan, ücretsiz öğren. İlk 10 rakip ve AI özeti çıkıp çıkmadığı da görünür.",
  alternates: { canonical: "/ucretsiz-sira-bulucu" },
};

export default function Page() {
  return (
    <>
      <RankFinder />
      <ToolGuide slug="sira" />
    </>
  );
}
