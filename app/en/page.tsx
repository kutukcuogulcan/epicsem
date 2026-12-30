import type { Metadata } from "next";
import HomePage from "@/components/marketing/HomePage";

export const metadata: Metadata = {
  title: "Epicsem — Does ChatGPT recommend you or your competitor?",
  description: "Ask ChatGPT, Gemini and Google AI Overviews the questions your buyers ask, every week. See who gets recommended, which sites are cited, and what to do next.",
  alternates: { canonical: "/en", languages: { tr: "/", en: "/en" } },
};

export default function HomeEn() {
  return <HomePage lang="en" />;
}
