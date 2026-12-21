/** /ai-tracker/<motor> SEO sayfalarının içeriği — yalnızca Epicsem'in gerçekten canlı test ettiği motorlar. */
export interface TrackerEngine {
  slug: string;
  name: string;
  vendor: string;
  color: string;
  /** Bu motorun ürün özellikleriyle ilgili kısa, doğrulanabilir not. */
  angle: string;
  /** Türkçe ekler (okunuşa göre): bulunma, yönelme, iyelik, belirtme; vendorIn = şirketin iyelik eki. */
  ek: { de: string; e: string; in: string; i: string; vendorIn: string };
}

export const TRACKER_ENGINES: TrackerEngine[] = [
  { slug: "chatgpt", name: "ChatGPT", vendor: "OpenAI", color: "#10a37f", angle: "En çok kullanılan AI asistanı; ürün ve hizmet önerisi isteyen kullanıcıların ilk durağı.", ek: { de: "'de", e: "'ye", in: "'nin", i: "'yi", vendorIn: "'ın" } },
  { slug: "claude", name: "Claude", vendor: "Anthropic", color: "#d97757", angle: "Uzun ve detaylı araştırma sorularında sık kullanılan, kaynak göstermeye özen gösteren asistan.", ek: { de: "'da", e: "'a", in: "'un", i: "'u", vendorIn: "'in" } },
  { slug: "gemini", name: "Gemini", vendor: "Google", color: "#4285f4", angle: "Google ekosistemine gömülü; Android, Gmail ve Google aramasıyla iç içe.", ek: { de: "'de", e: "'ye", in: "'nin", i: "'yi", vendorIn: "'ın" } },
];

export const engineBySlug = (s: string) => TRACKER_ENGINES.find((e) => e.slug === s);
