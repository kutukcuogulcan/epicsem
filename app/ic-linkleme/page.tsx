"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BTN2, Card, CardHeader, EmptyBlock, ErrorBlock, PageHeader, PageSkeleton, StatCard } from "@/components/ui";
import { useProject } from "@/components/ProjectProvider";
import type { LinkTarget } from "@/lib/internal-links";

interface Resp {
  error?: string;
  project: { domain: string } | null;
  crawledAt?: string | null;
  pages?: number;
  orphans?: number;
  weak?: number;
  avgInlinks?: number | null;
  targets?: LinkTarget[];
}

const path = (u: string) => u.replace(/^https?:\/\/[^/]+/, "") || "/";

/** İç Linkleme: son site taramasından az link alan sayfalar ve onlara link verebilecek sayfalar. AI yok, ek tarama yok. */
export default function InternalLinksPage() {
  const { project } = useProject();
  const [d, setD] = useState<Resp | null>(null);

  useEffect(() => {
    setD(null);
    fetch("/api/internal-links").then((r) => r.json()).then(setD).catch(() => setD({ error: "Veri alınamadı", project: null }));
  }, [project?.id]);

  const header = <PageHeader title="Hangi sayfaya iç link vermelisin?" description="Az iç link alan ya da hiç link almayan sayfaları bulur; her birine link verebilecek, konusu yakın sayfaları önerir. Son site taramasını kullanır, ek tarama ya da AI yok." />;
  if (!d) return <PageSkeleton />;
  if (d.error) return <div className="space-y-6">{header}<ErrorBlock message={d.error} /></div>;
  if (!d.project) return <div className="space-y-6">{header}<Card><EmptyBlock title="Önce bir proje seç" description="Sol alttaki proje seçiciden siteni seç ya da Proje Ayarları'ndan ekle." /></Card></div>;
  if (!d.crawledAt)
    return (
      <div className="space-y-6">
        {header}
        <Card>
          <EmptyBlock title={`${d.project.domain} için site taraması yok`} description="İç link haritası, sitenin tamamı tarandığında çıkar. Site Denetimi'nde Bütün site'yi tara; sonra burada görünür." action={<Link href="/import" className={BTN2}>Siteyi tara</Link>} />
        </Card>
      </div>
    );

  return (
    <div className="space-y-6">
      {header}
      <p className="text-xs text-sub">{d.project.domain} · son site taraması {new Date(d.crawledAt).toLocaleDateString("tr-TR")}</p>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Yetim sayfa" value={d.orphans ?? 0} hint="Sitemap'te var, hiçbir sayfadan link yok" />
        <StatCard label="Zayıf bağlı sayfa" value={d.weak ?? 0} hint="En fazla 1 iç link alıyor" />
        <StatCard label="Sayfa başına iç link" value={d.avgInlinks != null ? String(d.avgInlinks).replace(".", ",") : "—"} hint={`${d.pages} sayfa tarandı`} />
      </div>
      {!d.targets?.length ? (
        <Card><EmptyBlock title="Zayıf bağlı sayfa yok" description="Taranan her sayfa en az iki iç link alıyor. Yeni sayfa ekledikçe burayı tekrar kontrol et." /></Card>
      ) : (
        <Card>
          <CardHeader title="Link verilecek sayfalar" subtitle="Her satırda: güçlendirilecek sayfa ve ona link vermesi önerilen sayfalar. Link metni olarak hedef sayfanın konusunu anlatan bir ifade kullan." />
          <ul className="mt-2 divide-y divide-border text-sm">
            {d.targets.map((t) => (
              <li key={t.url} className="py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <a href={t.url} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate font-medium text-ink hover:underline">{t.label}</a>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] ${t.orphan ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}>{t.orphan ? "Yetim" : `${t.inlinks} iç link`}</span>
                </div>
                <div className="truncate text-xs text-sub">{path(t.url)}</div>
                {t.sources.length ? (
                  <ul className="mt-2 space-y-1">
                    {t.sources.map((s) => (
                      <li key={s.url} className="flex flex-wrap items-baseline gap-x-2 text-xs">
                        <span className="text-sub">Buradan link ver:</span>
                        <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-ink hover:underline">{s.label}</a>
                        <span className="text-sub">({path(s.url)}) · ortak konu: {s.shared.join(", ")}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-sub">Başlığı benzer bir sayfa bulunamadı; ana menüden ya da ilgili kategori sayfasından link ver.</p>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
