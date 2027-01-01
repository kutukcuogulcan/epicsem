"use client";

import { useEffect, useState } from "react";
import { Card, CardHeader, EmptyBlock, StatCard } from "@/components/ui";
import { useProject } from "@/components/ProjectProvider";
import type { LinkTarget } from "@/lib/internal-links";

interface Resp {
  crawledAt?: string | null;
  pages?: number;
  orphans?: number;
  weak?: number;
  avgInlinks?: number | null;
  targets?: LinkTarget[];
}

const path = (u: string) => u.replace(/^https?:\/\/[^/]+/, "") || "/";

/** Site Taraması > İç link fırsatları: aktif projenin son taramasından az link alan sayfalar ve onlara link verecek sayfalar. AI yok, ek tarama yok. */
export default function InternalLinksCard({ refreshKey }: { refreshKey?: number }) {
  const { project } = useProject();
  const [d, setD] = useState<Resp | null>(null);

  useEffect(() => {
    fetch("/api/internal-links").then((r) => (r.ok ? r.json() : null)).then(setD).catch(() => setD(null));
  }, [project?.id, refreshKey]);

  // Eski /ic-linkleme bağlantısı buraya #ic-linkleme ile gelir; kart geç yüklendiği için kaydırmayı veri gelince yap.
  useEffect(() => {
    if (d?.crawledAt && location.hash === "#ic-linkleme") document.getElementById("ic-linkleme")?.scrollIntoView();
  }, [d]);

  if (!d?.crawledAt) return null; // tarama yoksa sayfanın kendi "siteyi tara" boş durumu yeterli

  return (
    <section id="ic-linkleme" className="space-y-4 scroll-mt-6">
      <Card>
        <CardHeader
          title="İç link fırsatları"
          subtitle={`Az iç link alan ya da hiç link almayan sayfalar ve onlara link verebilecek, konusu yakın sayfalar · ${project?.domain ?? ""} son taraması ${new Date(d.crawledAt).toLocaleDateString("tr-TR")}`}
        />
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <StatCard label="Yetim sayfa" value={d.orphans ?? 0} hint="Sitemap'te var, hiçbir sayfadan link yok" />
          <StatCard label="Zayıf bağlı sayfa" value={d.weak ?? 0} hint="En fazla 1 iç link alıyor" />
          <StatCard label="Sayfa başına iç link" value={d.avgInlinks != null ? String(d.avgInlinks).replace(".", ",") : "—"} hint={`${d.pages} sayfa tarandı`} />
        </div>
        {!d.targets?.length ? (
          <EmptyBlock title="Zayıf bağlı sayfa yok" description="Taranan her sayfa en az iki iç link alıyor. Yeni sayfa ekledikçe tekrar tara." />
        ) : (
          <>
            <p className="mt-4 text-xs text-sub">Her satırda: güçlendirilecek sayfa ve ona link vermesi önerilen sayfalar. Link metni olarak hedef sayfanın konusunu anlatan bir ifade kullan.</p>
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
          </>
        )}
      </Card>
    </section>
  );
}
