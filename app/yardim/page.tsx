import type { Metadata } from "next";
import Link from "next/link";
import { CARD } from "@/components/ui";
import { TOOL_ICONS } from "@/components/ToolIcons";
import { HELP_COLLECTIONS, HELP_GUIDES, helpIcon } from "@/lib/help-guides";

export const metadata: Metadata = {
  title: "Epicsem nasıl kullanılır? Yardım merkezi",
  description: "Sıra takibi, GEO görünürlük, site denetimi, anahtar kelime planlayıcı ve diğer Epicsem araçlarının adım adım kullanım kılavuzu.",
  alternates: { canonical: "/yardim" },
};

export default function Page() {
  return (
    <div className="mx-auto max-w-5xl px-5 pb-20 pt-14">
      <div className="text-center">
        <span className="inline-flex rounded-full bg-accent/10 px-3 py-1 text-xs font-medium text-accent">Yardım merkezi</span>
        <h1 className="mx-auto mt-4 max-w-2xl text-[34px] font-semibold leading-tight tracking-tight text-ink md:text-[44px]">Epicsem nasıl kullanılır?</h1>
        <p className="mx-auto mt-3 max-w-xl text-[15px] text-sub">Her araç için kısa, adım adım kılavuz: nereye tıklayacağın, sonucu nasıl okuyacağın ve sık sorulanlar.</p>
      </div>

      {HELP_COLLECTIONS.map((c) => {
        const guides = HELP_GUIDES.filter((g) => g.collection === c);
        if (!guides.length) return null;
        return (
          <section key={c} className="mt-12">
            <h2 className="text-lg font-semibold text-ink">{c}</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {guides.map((g) => (
                <Link key={g.slug} href={`/yardim/${g.slug}`} className={`${CARD} group flex gap-3 p-5 transition-colors hover:border-accent/40`}>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-ink/70 transition-colors group-hover:bg-accent/10 group-hover:text-accent">{TOOL_ICONS[helpIcon(g)]}</span>
                  <span className="min-w-0">
                    <span className="block text-[15px] font-semibold text-ink group-hover:text-accent">{g.label}</span>
                    <span className="mt-1 block text-[13px] leading-snug text-sub">{g.blurb}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        );
      })}

      <div className="mt-14 flex flex-col items-center gap-4 rounded-2xl border border-[#BDB4FF] bg-accent/[0.04] p-6 text-center md:flex-row md:text-left">
        <div className="flex-1">
          <h2 className="text-base font-semibold">Denemek için hesap açman yeterli</h2>
          <p className="mt-1 text-[13px] text-sub">Kılavuzdaki her adımı 7 gün ücretsiz deneyebilirsin; kart bilgisi gerekmez.</p>
        </div>
        <Link href="/login" className="inline-flex h-11 items-center justify-center rounded-[12px] bg-accent px-5 text-sm font-medium text-white hover:opacity-90">Ücretsiz başla →</Link>
      </div>
    </div>
  );
}
