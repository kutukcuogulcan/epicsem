/**
 * "Araç Sigortası ve Kasko: Kasko neyi kapsıyor?" → { topic: "Araç Sigortası ve Kasko", text: "Kasko neyi kapsıyor?" }.
 * Önek kısa bir başlık olmalı (≤6 kelime, soru işareti yok, adres değil); yoksa satır olduğu gibi "Genel" konusunda kalır.
 */
export function parsePromptLine(line: string): { topic: string; text: string } {
  const m = line.match(/^([^:?]{1,48}):\s*(?!\/\/)(.+)$/);
  if (m && m[1].trim().split(/\s+/).length <= 6) return { topic: m[1].trim(), text: m[2].trim() };
  return { topic: "Genel", text: line };
}
