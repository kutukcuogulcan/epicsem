import type { Metadata } from "next";
import RankFinder from "./RankFinder";
import ToolGuide, { ToolCrumb } from "@/components/ToolGuide";

export const metadata: Metadata = {
  title: "Ücretsiz Google Sıra Bulucu — Kaçıncı sıradasın? | Epicsem",
  description: "Sitenin bir anahtar kelimede Google Türkiye'de kaçıncı sırada olduğunu kayıt olmadan, ücretsiz öğren. İlk 10 rakip ve AI özeti çıkıp çıkmadığı da görünür.",
  alternates: { canonical: "/ucretsiz-sira-bulucu" },
};

export default function Page() {
  return (
    <>
      <ToolCrumb slug="sira" />
      <RankFinder />
      <ToolGuide slug="sira" />
    </>
  );
}
