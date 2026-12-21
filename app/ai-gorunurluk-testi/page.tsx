import type { Metadata } from "next";
import FreeCheck from "./FreeCheck";
import ToolGuide, { ToolCrumb } from "@/components/ToolGuide";

export const metadata: Metadata = {
  title: "Ücretsiz AI Görünürlük Testi — ChatGPT'ye hazır mısın?",
  description: "Siten ChatGPT, Gemini, Perplexity ve Google AI Özeti'nde kaynak gösterilmeye hazır mı? AI botları, llms.txt ve yapısal veriyi 30 saniyede test et.",
  alternates: { canonical: "/ai-gorunurluk-testi" },
};

export default function Page() {
  return (
    <>
      <ToolCrumb slug="ai-test" />
      <FreeCheck />
      <ToolGuide slug="ai-test" />
    </>
  );
}
