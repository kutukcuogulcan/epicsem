import { SITE_URL } from "@/lib/site";
import { liveGuides } from "@/lib/tool-guides";
import { publishedArticles } from "@/lib/articles";
import { TRACKER_ENGINES } from "@/lib/ai-tracker-engines";
import { metadata as audit } from "@/app/features/seo-axo-audit/page";
import { metadata as geo } from "@/app/features/geo-visibility/page";
import { metadata as monitor } from "@/app/features/axo-monitoring/page";
import { metadata as crawl } from "@/app/features/bulk-import/page";
import { metadata as studio } from "@/app/features/content-studio/page";
import { metadata as clients } from "@/app/features/clients/page";
import { metadata as prompts } from "@/app/features/claude-code-prompts/page";

// Kendi AI testimizin aradığı dosya (llmstxt.org biçimi); yalnızca sitedeki gerçek sayfa ve metinler.
export const dynamic = "force-static";

const link = (path: string, title: string, note?: string) => `- [${title.replace(/ \| Epicsem$/, "")}](${SITE_URL}${path})${note ? `: ${note}` : ""}`;

export function GET() {
  const features = { "seo-axo-audit": audit, "geo-visibility": geo, "axo-monitoring": monitor, "bulk-import": crawl, "content-studio": studio, clients, "claude-code-prompts": prompts };
  const body = [
    "# Epicsem",
    "",
    "> Google sıralamanı ve ChatGPT, Gemini, Claude gibi AI cevaplarındaki görünürlüğünü tek panelde ölç. Türkçe SEO ve GEO/AEO aracı: sıra takibi, site denetimi, AI görünürlük takibi.",
    "",
    "## Ücretsiz araçlar (kayıt gerekmez)",
    ...liveGuides().map((g) => link(g.href, g.label, g.blurb)),
    "",
    "## Özellikler",
    ...Object.entries(features).map(([slug, m]) => link(`/features/${slug}`, String(m.title), String(m.description))),
    ...TRACKER_ENGINES.map((e) => link(`/ai-tracker/${e.slug}`, `${e.name} görünürlük takibi`, e.angle)),
    "",
    "## Rehberler",
    link("/rehber", "Tüm rehberler"),
    ...publishedArticles().map((a) => link(`/rehber/${a.slug}`, a.title, a.description)),
    "",
    "## Şirket",
    link("/pricing", "Fiyatlar", "Başlangıç, Pro ve Ajans paketleri; 7 gün ücretsiz deneme."),
    link("/karsilastirma", "Diğer SEO araçlarıyla karşılaştırma"),
    link("/iletisim", "İletişim"),
    link("/privacy", "Gizlilik"),
    link("/terms", "Kullanım koşulları"),
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
