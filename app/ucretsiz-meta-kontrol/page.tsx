import type { Metadata } from "next";
import MetaChecker from "./MetaChecker";
import ToolGuide, { ToolCrumb } from "@/components/ToolGuide";

export const metadata: Metadata = {
  title: "Ücretsiz Meta Etiket Kontrolü — Title ve OG | Epicsem",
  description: "Title, meta açıklama, canonical, H1, Open Graph ve yapısal veriyi kayıt olmadan ücretsiz kontrol et; Google önizlemesini ve düzeltmeleri gör.",
  alternates: { canonical: "/ucretsiz-meta-kontrol" },
};

export default function Page() {
  return (
    <>
      <ToolCrumb slug="meta" />
      <MetaChecker />
      <ToolGuide slug="meta" />
    </>
  );
}
