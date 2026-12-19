import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { anchorOf } from "@/components/ToolGuide";
import { ARTICLES } from "@/lib/articles";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { TOOL_GUIDES } from "@/lib/tool-guides";

export const dynamicParams = false;
export const generateStaticParams = () => ARTICLES.map((a) => ({ slug: a.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const a = ARTICLES.find((x) => x.slug === slug);
  if (!a) notFound();
  return { title: `${a.title} | Epicsem`, description: a.description, alternates: { canonical: `/rehber/${a.slug}` }, robots: a.draft ? { index: false, follow: false } : undefined };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = ARTICLES.find((x) => x.slug === slug);
  if (!a) notFound();
  const tool = TOOL_GUIDES.find((t) => t.slug === a.tool)!;
  const schema = { "@context": "https://schema.org", "@type": "Article", headline: a.title, description: a.description, dateModified: a.updated, inLanguage: "tr", mainEntityOfPage: `${SITE_URL}/rehber/${a.slug}`, publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL } };
  return (
    <article className="mx-auto max-w-2xl px-5 pb-20 pt-14">
      {!a.draft && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />}
      {a.draft && <p className="mb-6 rounded-xl border border-warn/40 bg-warn/10 px-4 py-2 text-[13px] text-ink">Taslak: bu yazı henüz yayında değil; listede ve Google&apos;da görünmez.</p>}
      <Link href="/rehber" className="text-[13px] font-medium text-accent hover:underline">← Rehberler</Link>
      <h1 className="mt-3 text-[30px] font-semibold leading-tight tracking-tight text-ink md:text-[38px]">{a.title}</h1>
      <p className="mt-3 text-[15px] text-sub">{a.description}</p>
      <p className="mt-2 text-xs text-sub">Güncelleme: {new Date(a.updated).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })}</p>

      <nav aria-label="İçindekiler" className="mt-8 rounded-2xl border border-border p-5">
        <div className="text-sm font-semibold text-ink">İçindekiler</div>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-[14px]">
          {a.sections.map((s) => (
            <li key={s.h}><a href={`#${anchorOf(s.h)}`} className="text-ink hover:text-accent">{s.h}</a></li>
          ))}
        </ol>
      </nav>

      {a.sections.map((s) => (
        <section key={s.h} id={anchorOf(s.h)} className="mt-9 scroll-mt-24">
          <h2 className="text-xl font-semibold text-ink">{s.h}</h2>
          {s.p.map((t) => (
            <p key={t} className="mt-3 text-[16px] leading-8 text-ink/80">{t}</p>
          ))}
        </section>
      ))}

      <div className="mt-12 flex flex-col items-center gap-4 rounded-2xl border border-[#BDB4FF] bg-accent/[0.04] p-6 text-center md:flex-row md:text-left">
        <div className="flex-1">
          <h2 className="text-base font-semibold">Kendi sitende hemen dene</h2>
          <p className="mt-1 text-[13px] text-sub">{tool.blurb} Kayıt gerekmez.</p>
        </div>
        <Link href={tool.href} className="inline-flex h-11 shrink-0 items-center justify-center rounded-[12px] bg-accent px-5 text-sm font-medium text-white hover:opacity-90">{tool.label} · ücretsiz →</Link>
      </div>
    </article>
  );
}
