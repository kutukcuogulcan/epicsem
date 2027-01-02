import Link from "next/link";
import { NAV_GROUPS } from "@/lib/nav-groups";
import { TOOL_ICONS } from "./ToolIcons";
import { guideHref } from "@/lib/help-guides";

/** Kategorili araç dizini (ana sayfa ve Genel Bakış): her grup başlık + açıklama, altında ikonlu araç kartları. Kaynak NAV_GROUPS. guides: kartlar kullanım kılavuzuna gider (vitrin). */
export default function ToolDirectory({ skip = [], guides = false }: { skip?: string[]; guides?: boolean }) {
  return (
    <div className="space-y-8">
      {NAV_GROUPS.filter((g) => !skip.includes(g.title)).map((g) => (
        <section key={g.title} aria-labelledby={`arac-${g.title}`}>
          <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <h3 id={`arac-${g.title}`} className="text-base font-semibold text-ink">{g.title}</h3>
            {g.desc && <p className="text-sm text-sub">{g.desc}</p>}
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {g.items.map((t) => (
              <li key={t.href}>
                <Link href={guides ? guideHref(t.href) : t.href} className="group flex h-full items-start gap-3 rounded-xl border border-border bg-panel p-4 transition-colors hover:border-accent/40 hover:bg-accent/[0.03]">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-ink/70 transition-colors group-hover:bg-accent/10 group-hover:text-accent">{TOOL_ICONS[t.icon]}</span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-2 text-sm font-semibold text-ink group-hover:text-accent">
                      {t.label}
                      {t.badge && <span className="text-[11px] text-sub">{t.badge.toLocaleLowerCase("tr")}</span>}
                    </span>
                    {t.desc && <span className="mt-0.5 block text-xs leading-relaxed text-sub">{t.desc}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
