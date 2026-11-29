import Link from "next/link";

const TABS = [
  { key: "list", href: "/editor", label: "Liste" },
  { key: "calendar", href: "/calendar", label: "Takvim ve onay" },
] as const;

/** Yazılar bölümü: aynı yazıların liste ve takvim/onay görünümleri arasında geçiş (UnderlineTabs görünümünde, sayfa linki). */
export function WritingTabs({ active }: { active: "list" | "calendar" }) {
  return (
    <nav aria-label="Yazılar" className="flex gap-8 border-b border-border">
      {TABS.map((t) => (
        <Link key={t.key} href={t.href} aria-current={active === t.key ? "page" : undefined} className={`relative whitespace-nowrap pb-3 text-sm font-medium transition-colors ${active === t.key ? "text-accent" : "text-sub hover:text-ink"}`}>
          {t.label}
          {active === t.key && <span className="absolute bottom-0 left-0 h-[2px] w-full bg-accent" />}
        </Link>
      ))}
    </nav>
  );
}
