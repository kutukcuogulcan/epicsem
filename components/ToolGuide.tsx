import Link from "next/link";
import ViewPing from "./ViewPing";

export type GuideSection = { h: string; p: string[] };

const TOOLS = [
  { href: "/ai-gorunurluk-testi", label: "AI görünürlük testi", slug: "ai-test" },
  { href: "/ucretsiz-robots-kontrol", label: "AI botu kontrolü", slug: "robots" },
  { href: "/ucretsiz-meta-kontrol", label: "Meta etiket kontrolü", slug: "meta" },
  { href: "/ucretsiz-sira-bulucu", label: "Google sıra bulucu", slug: "sira" },
  { href: "/ucretsiz-site-hizi", label: "Site hızı testi", slug: "hiz" },
];

/** Ücretsiz araç sayfalarının altındaki rehber metni ve diğer ücretsiz araçlara bağlantılar (sunucuda render edilir, arama motoru okur). */
export default function ToolGuide({ title, sections, current }: { title: string; sections: GuideSection[]; current: string }) {
  const slug = TOOLS.find((t) => t.href === current)?.slug;
  return (
    <section className="mx-auto max-w-2xl px-5 pb-20">
      {slug && <ViewPing tool={slug} />}
      <h2 className="text-2xl font-semibold tracking-tight text-ink">{title}</h2>
      {sections.map((s) => (
        <div key={s.h} className="mt-7">
          <h3 className="text-[17px] font-semibold text-ink">{s.h}</h3>
          {s.p.map((t) => (
            <p key={t} className="mt-2 text-[15px] leading-7 text-sub">{t}</p>
          ))}
        </div>
      ))}
      <nav aria-label="Diğer ücretsiz araçlar" className="mt-12 border-t border-border pt-6">
        <h3 className="text-sm font-semibold text-ink">Diğer ücretsiz araçlar</h3>
        <ul className="mt-3 flex flex-wrap gap-2">
          {TOOLS.filter((t) => t.href !== current).map((t) => (
            <li key={t.href}>
              <Link href={t.href} className="inline-flex rounded-full border border-border px-3 py-1.5 text-[13px] font-medium hover:border-accent/40 hover:text-accent">{t.label}</Link>
            </li>
          ))}
          <li>
            <Link href="/karsilastirma" className="inline-flex rounded-full border border-border px-3 py-1.5 text-[13px] font-medium hover:border-accent/40 hover:text-accent">Rakiplerle karşılaştır</Link>
          </li>
        </ul>
      </nav>
    </section>
  );
}
