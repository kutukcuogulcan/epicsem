import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import FAQSection from "@/components/FAQSection";
import HelpText from "@/components/HelpText";
import { HELP_COLLECTIONS, HELP_GUIDES } from "@/lib/help-guides";

export const dynamicParams = false;
export const generateStaticParams = () => HELP_GUIDES.map((g) => ({ slug: g.slug }));

const find = async (params: Promise<{ slug: string }>) => {
  const { slug } = await params;
  return HELP_GUIDES.find((g) => g.slug === slug) ?? notFound();
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const g = await find(params);
  return { title: `${g.title} | Epicsem yardım`, description: g.blurb, alternates: { canonical: `/yardim/${g.slug}` } };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const g = await find(params);
  const i = HELP_GUIDES.indexOf(g);
  const [prev, next] = [HELP_GUIDES[i - 1], HELP_GUIDES[i + 1]];
  return (
    <div className="mx-auto flex max-w-6xl gap-10 px-5 pb-20 pt-12">
      <nav aria-label="Kılavuzlar" className="sticky top-24 hidden max-h-[calc(100vh-8rem)] w-56 shrink-0 self-start overflow-y-auto lg:block">
        <Link href="/yardim" className="text-sm font-semibold text-ink hover:text-accent">Yardım merkezi</Link>
        {HELP_COLLECTIONS.map((c) => (
          <div key={c} className="mt-4">
            <div className="text-xs font-medium text-sub">{c}</div>
            <ul className="mt-1 space-y-px">
              {HELP_GUIDES.filter((x) => x.collection === c).map((x) => (
                <li key={x.slug}>
                  <Link href={`/yardim/${x.slug}`} aria-current={x === g ? "page" : undefined} className={`block rounded-md px-2 py-1 text-[13px] ${x === g ? "bg-accent/10 font-medium text-accent" : "text-ink/75 hover:bg-muted hover:text-ink"}`}>{x.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <article className="min-w-0 max-w-2xl flex-1">
        <div className="text-[13px] text-sub">
          <Link href="/yardim" className="font-medium text-accent hover:underline">Yardım merkezi</Link> / {g.collection}
        </div>
        <h1 className="mt-3 text-[30px] font-semibold leading-tight tracking-tight text-ink md:text-[36px]">{g.title}</h1>
        {g.overview.map((t) => (
          <p key={t} className="mt-4 text-[16px] leading-7 text-ink/80"><HelpText text={t} /></p>
        ))}
        <Link href={g.href} className="mt-6 inline-flex h-10 items-center rounded-[12px] bg-accent px-4 text-sm font-medium text-white hover:opacity-90">{g.label} aracını aç →</Link>

        {/* Gerçek ekran: geçici deneme hesabında Epicsem'in kendi sitesiyle çekildi (scripts/check-help-guides her rehberde dosyayı arar). */}
        <Image src={`/yardim/${g.slug}.jpg`} alt={`${g.label} ekranı`} width={2080} height={1336} sizes="(min-width: 1024px) 760px, 100vw" className="mt-8 w-full rounded-xl border border-border shadow-sm" priority />

        {g.warn && (
          <p role="note" className="mt-8 rounded-xl border border-warn/40 bg-warn/10 px-4 py-3 text-[14px] leading-6 text-ink"><strong className="font-semibold">Önce şunu bil: </strong><HelpText text={g.warn} /></p>
        )}

        {g.sections.map((s) => (
          <section key={s.h} className="mt-10">
            <h2 className="text-xl font-semibold text-ink">{s.h}</h2>
            {s.steps && (
              <ol className="mt-4 space-y-3">
                {s.steps.map((t, n) => (
                  <li key={t} className="flex gap-3 text-[15px] leading-7 text-ink/80">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/10 text-xs font-semibold text-accent">{n + 1}</span>
                    <span><HelpText text={t} /></span>
                  </li>
                ))}
              </ol>
            )}
            {s.bullets && (
              <ul className="mt-4 list-disc space-y-2 pl-5 text-[15px] leading-7 text-ink/80 marker:text-accent">
                {s.bullets.map((t) => (
                  <li key={t}><HelpText text={t} /></li>
                ))}
              </ul>
            )}
          </section>
        ))}

        {g.tip && (
          <p role="note" className="mt-10 rounded-xl border border-accent/25 bg-accent/[0.05] px-4 py-3 text-[14px] leading-6 text-ink"><strong className="font-semibold">İpucu: </strong><HelpText text={g.tip} /></p>
        )}

        <div className="mt-14">
          <FAQSection items={g.faq.map((f) => ({ q: f.q, a: f.a.replace(/\*\*/g, "") }))} />
        </div>

        <nav aria-label="Önceki ve sonraki kılavuz" className="mt-12 grid gap-3 sm:grid-cols-2">
          {prev ? (
            <Link href={`/yardim/${prev.slug}`} className="rounded-xl border border-border p-4 hover:border-accent/40">
              <span className="text-xs text-sub">← Önceki</span>
              <span className="mt-1 block text-sm font-medium text-ink">{prev.label}</span>
            </Link>
          ) : <span />}
          {next && (
            <Link href={`/yardim/${next.slug}`} className="rounded-xl border border-border p-4 text-right hover:border-accent/40">
              <span className="text-xs text-sub">Sonraki →</span>
              <span className="mt-1 block text-sm font-medium text-ink">{next.label}</span>
            </Link>
          )}
        </nav>
      </article>
    </div>
  );
}
