import type { Metadata } from "next";
import MetaChecker from "./MetaChecker";
import ToolGuide from "@/components/ToolGuide";

export const metadata: Metadata = {
  title: "Ücretsiz Meta Etiket Kontrolü — Title, açıklama, canonical, OG | Epicsem",
  description: "Bir sayfanın title, meta açıklama, canonical, robots, H1, Open Graph ve yapısal veri etiketlerini kayıt olmadan ücretsiz kontrol et; Google önizlemesini ve düzeltmeleri gör.",
  alternates: { canonical: "/ucretsiz-meta-kontrol" },
};

export default function Page() {
  return (
    <>
      <MetaChecker />
      <ToolGuide slug="meta" />
    </>
  );
}
