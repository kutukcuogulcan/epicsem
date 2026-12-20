import type { Metadata } from "next";
import Link from "next/link";
import { anchorOf } from "@/components/ToolGuide";
import { CARD } from "@/components/ui";
import { liveGuides } from "@/lib/tool-guides";
import { publishedArticles } from "@/lib/articles";

export const metadata: Metadata = {
  title: "SEO ve AI Görünürlüğü Rehberleri — Ücretsiz araçlarla birlikte | Epicsem",
  description: "AI görünürlüğü (GEO), robots.txt ve AI botları, meta etiketler, site hızı ve Google sıralaması üzerine Türkçe rehberler; her biri ücretsiz bir kontrol aracıyla.",
  alternates: { canonical: "/rehber" },
};

const TOPICS: { title: string; slugs: string[] }[] = [
  { title: "AI görünürlüğü", slugs: ["ai-test", "robots"] },
  { title: "Teknik SEO", slugs: ["meta", "hiz"] },
  { title: "Google sıralaması", slugs: ["sira"] },
];

export default function Page() {
  return (
    <div className="mx-auto max-w-5xl px-5 pb-20 pt-14">
      <div className="text-center">
        <span className="inline-flex rounded-full bg-accent/10 px-3 py-1 text-xs font-medium text-accent">Rehber merkezi</span>
        <h1 className="mx-auto mt-4 max-w-2xl text-[34px] font-semibold leading-tight tracking-tight text-ink md:text-[44px]">SEO ve AI görünürlüğü rehberleri</h1>
        <p className="mx-auto mt-3 max-w-xl text-[15px] text-sub">Kısa, uygulanabilir Türkçe rehberler. Her rehberin yanında, anlatılanı kendi sitende hemen kontrol edebileceğin ücretsiz bir araç var.</p>
      </div>

      {publishedArticles().length > 0 && (
        <section className="mt-12">
          <h2 className="text-lg font-semibold text-ink">Yazılar</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {publishedArticles().map((a) => (
              <Link key={a.slug} href={`/rehber/${a.slug}`} className={`${CARD} block p-6 transition-colors hover:border-accent/40`}>
                <h3 className="text-base font-semibold text-ink">{a.title}</h3>
                <p className="mt-1 text-[13px] text-sub">{a.description}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {TOPICS.map((t) => (
        <section key={t.title} className="mt-12">
          <h2 className="text-lg font-semibold text-ink">{t.title}</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {liveGuides().filter((g) => t.slugs.includes(g.slug)).map((g) => {
              const s = g.slug;
              return (
                <article key={s} className={`${CARD} flex flex-col p-6`}>
                  <h3 className="text-base font-semibold text-ink">
                    <Link href={`${g.href}#${anchorOf(g.sections[0].h)}`} className="hover:text-accent">{g.title}</Link>
                  </h3>
                  <p className="mt-1 text-[13px] text-sub">{g.blurb}</p>
                  <ul className="mt-4 flex-1 space-y-1.5">
                    {g.sections.map((sec) => (
                      <li key={sec.h}>
                        <Link href={`${g.href}#${anchorOf(sec.h)}`} className="text-[14px] text-ink hover:text-accent">→ {sec.h}</Link>
                      </li>
                    ))}
                  </ul>
                  <Link href={g.href} className="mt-5 inline-flex h-10 items-center justify-center self-start rounded-[12px] bg-accent px-4 text-sm font-medium text-white hover:opacity-90">{g.label} · ücretsiz →</Link>
                </article>
              );
            })}
          </div>
        </section>
      ))}

      <div className="mt-14 flex flex-col items-center gap-4 rounded-2xl border border-[#BDB4FF] bg-accent/[0.04] p-6 text-center md:flex-row md:text-left">
        <div className="flex-1">
          <h2 className="text-base font-semibold">Tek tek kontrol yerine her hafta otomatik takip</h2>
          <p className="mt-1 text-[13px] text-sub">Ücretsiz hesapla siteni denetleyelim, Google sıralarını her gün ve AI cevaplarındaki yerini her hafta ölçelim. 7 gün ücretsiz, kart gerekmez.</p>
        </div>
        <Link href="/login" className="inline-flex h-11 items-center justify-center rounded-[12px] bg-accent px-5 text-sm font-medium text-white hover:opacity-90">Ücretsiz başla →</Link>
      </div>
    </div>
  );
}
