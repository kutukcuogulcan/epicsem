"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV_GROUPS } from "@/lib/nav-groups";
import { TOOL_ICONS } from "./ToolIcons";

/** Pazarlama sitesinin mobil menüsü: kategorili araç listesi + ana bağlantılar. Sayfa değişince kapanır. */
export default function MobileMenu({ links, label, guides = {} }: { links: { href: string; label: string }[]; label: string; guides?: Record<string, string> }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobil-menu" aria-label={label} className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-ink/70">
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
          {open ? <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /> : <path d="M3 5h12M3 9h12M3 13h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />}
        </svg>
      </button>
      {open && (
        <nav id="mobil-menu" aria-label={label} className="absolute inset-x-0 top-full z-30 h-[calc(100dvh-4.5rem)] overflow-y-auto border-t border-border bg-panel px-4 pb-8 pt-4">
          <div className="grid grid-cols-2 gap-2 border-b border-border pb-4">
            {links.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-lg bg-muted px-3 py-2.5 text-sm font-medium text-ink/80">
                {l.label}
              </Link>
            ))}
          </div>
          {NAV_GROUPS.map((g) => (
            <section key={g.title} className="border-b border-border py-4 last:border-0">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-sub">{g.title}</h3>
              <ul className="space-y-0.5">
                {g.items.map((t) => (
                  <li key={t.href}>
                    <Link href={guides[t.href] ?? t.href} onClick={() => setOpen(false)} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-ink/70">{TOOL_ICONS[t.icon]}</span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 text-sm font-medium text-ink">
                          {t.label}
                          {t.badge && <span className="text-[11px] text-sub">{t.badge.toLocaleLowerCase("tr")}</span>}
                        </span>
                        {t.desc && <span className="block truncate text-xs text-sub">{t.desc}</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>
      )}
    </div>
  );
}
