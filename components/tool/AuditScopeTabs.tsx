import Link from "next/link";

/** Site Denetimi'nin iki kapsamı tek araçta: tek sayfa (/audit) ve bütün site taraması (/import). */
export default function AuditScopeTabs({ active }: { active: "page" | "site" }) {
  const cls = (on: boolean) =>
    `inline-flex h-8 items-center rounded-[9px] px-3 text-[13px] font-medium ${on ? "bg-accent/5 text-ink shadow-[inset_0_0_0_1px_#BDB4FF]" : "text-sub shadow-[inset_0_0_0_1px_#E4E5E8] hover:text-ink"}`;
  return (
    <nav aria-label="Denetim kapsamı" className="flex gap-1.5">
      <Link href="/audit" aria-current={active === "page" ? "page" : undefined} className={cls(active === "page")}>
        Tek sayfa
      </Link>
      <Link href="/import" aria-current={active === "site" ? "page" : undefined} className={cls(active === "site")}>
        Bütün site
      </Link>
    </nav>
  );
}
