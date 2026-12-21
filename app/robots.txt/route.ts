import { AI_BOTS } from "@/lib/ai-bots";
import { SITE_URL } from "@/lib/site";

// Kendi robots.txt'miz: denetlediğimiz dosyanın aynısı. Tüm AI botlarına (lib/ai-bots.ts) açık;
// Content-Signal satırı Next'in robots.ts biçiminde yazılamadığı için düz metin.
// ai-train=yes: eğitim botları (GPTBot vb.) zaten izinli, satır mevcut tercihi yazıya döküyor.
export const dynamic = "force-static";

export function GET() {
  const body = [
    "User-Agent: *",
    "Content-Signal: search=yes, ai-input=yes, ai-train=yes",
    "Allow: /",
    "Disallow: /api/",
    "",
    ...AI_BOTS.flatMap((b) => [`User-Agent: ${b.userAgent}`, "Allow: /", ""]),
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
