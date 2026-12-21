import Link from "next/link";
import ViewPing from "./ViewPing";
import { liveGuides, TOOL_GUIDES } from "@/lib/tool-guides";
import { SITE_URL } from "@/lib/site";

/** Başlıktan bağlantı çapası: /rehber'den bölüme doğrudan gidilir. */
export const anchorOf = (h: string) =>
  h.toLocaleLowerCase("tr").replace(/[çğıöşü]/g, (c) => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" })[c]!).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Araç sayfasının üstündeki görünür sayfa yolu (BreadcrumbList şemasıyla aynı). */
export function ToolCrumb({ slug }: { slug: string }) {
  const g = TOOL_GUIDES.find((t) => t.slug === slug)!;
  return (
    <nav aria-label="Sayfa yolu" className="mx-auto max-w-4xl px-5 text-[13px] text-sub">
      <Link href="/" className="hover:text-accent">Epicsem</Link>
      <span aria-hidden className="mx-1.5">›</span>
      <Link href="/rehber" className="hover:text-accent">Rehberler</Link>
      <span aria-hidden className="mx-1.5">›</span>
      <span aria-current="page" className="text-ink">{g.label}</span>
    </nav>
  );
}

/** Ücretsiz araç sayfalarının altındaki rehber metni ve diğer ücretsiz araçlara bağlantılar (sunucuda render edilir, arama motoru okur). */
export default function ToolGuide({ slug }: { slug: string }) {
  const g = TOOL_GUIDES.find((t) => t.slug === slug)!;
  const jsonLd = [
    { "@context": "https://schema.org", "@type": "WebApplication", name: g.label, url: `${SITE_URL}${g.href}`, applicationCategory: "BusinessApplication", operatingSystem: "Web", inLanguage: "tr", isAccessibleForFree: true, offers: { "@type": "Offer", price: "0", priceCurrency: "TRY" }, provider: { "@type": "Organization", name: "Epicsem", url: SITE_URL } },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Epicsem", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Rehberler", item: `${SITE_URL}/rehber` },
      { "@type": "ListItem", position: 3, name: g.label, item: `${SITE_URL}${g.href}` },
    ] },
  ];
  return (
    <section className="mx-auto max-w-2xl px-5 pb-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ViewPing tool={slug} />
      <h2 className="text-2xl font-semibold tracking-tight text-ink">{g.title}</h2>
      {g.sections.map((s) => (
        <div key={s.h} id={anchorOf(s.h)} className="mt-7 scroll-mt-24">
          <h3 className="text-[17px] font-semibold text-ink">{s.h}</h3>
          {s.p.map((t) => (
            <p key={t} className="mt-2 text-[15px] leading-7 text-sub">{t}</p>
          ))}
        </div>
      ))}
      <nav aria-label="Diğer ücretsiz araçlar" className="mt-12 border-t border-border pt-6">
        <h3 className="text-sm font-semibold text-ink">Diğer ücretsiz araçlar</h3>
        <ul className="mt-3 flex flex-wrap gap-2">
          {liveGuides().filter((t) => t.slug !== slug).map((t) => (
            <li key={t.href}>
              <Link href={t.href} className="inline-flex rounded-full border border-border px-3 py-1.5 text-[13px] font-medium hover:border-accent/40 hover:text-accent">{t.label}</Link>
            </li>
          ))}
          <li>
            <Link href="/rehber" className="inline-flex rounded-full border border-border px-3 py-1.5 text-[13px] font-medium hover:border-accent/40 hover:text-accent">Tüm rehberler</Link>
          </li>
          <li>
            <Link href="/karsilastirma" className="inline-flex rounded-full border border-border px-3 py-1.5 text-[13px] font-medium hover:border-accent/40 hover:text-accent">Rakiplerle karşılaştır</Link>
          </li>
        </ul>
      </nav>
    </section>
  );
}
