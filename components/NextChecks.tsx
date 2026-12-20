import Link from "next/link";

const ALL = [
  { href: "/ai-gorunurluk-testi", label: "AI görünürlük testi" },
  { href: "/ucretsiz-robots-kontrol", label: "AI botu kontrolü" },
  { href: "/ucretsiz-meta-kontrol", label: "Meta etiket kontrolü" },
];

/** Ücretsiz araç sonucunun altında: aynı siteyle diğer araçlara geç (adres hazır gelir). */
export default function NextChecks({ host, current }: { host: string; current: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-[13px]">
      <span className="text-sub">{host} için sıradaki kontrol:</span>
      {ALL.filter((t) => t.href !== current).map((t) => (
        <Link key={t.href} href={`${t.href}?url=${encodeURIComponent(host)}`} className="rounded-full border border-border px-3 py-1 font-medium hover:border-accent/40 hover:text-accent">{t.label} →</Link>
      ))}
    </div>
  );
}
