"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BTN2, Card, CardHeader, EmptyBlock, ErrorBlock, PageHeader, PageSkeleton, StatCard } from "@/components/ui";
import type { AiTrafficReport } from "@/lib/ai-traffic";

interface Resp {
  ready: boolean;
  saEmail: string | null;
  connected?: boolean;
  days?: number;
  report?: AiTrafficReport | null;
  gaError?: string | null;
  gsc?: { date: string; clicks: number; impressions: number }[] | null;
  gscError?: string | null;
  gscSite?: string | null;
}

const n = (v: number) => v.toLocaleString("tr-TR");

/** AI trafiği: ChatGPT, Perplexity, Gemini, Copilot, Claude… kaynaklı ziyaretler ve dönüşümler (GA4) + Google tıklamaları (Search Console). */
export default function AiTrafficPage() {
  const [days, setDays] = useState(28);
  const [d, setD] = useState<Resp | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setD(null);
    setErr(null);
    fetch(`/api/ai-traffic?days=${days}`)
      .then((r) => r.json())
      .then(setD)
      .catch(() => setErr("Veri alınamadı"));
  }, [days]);

  if (err) return <ErrorBlock message={err} />;
  if (!d) return <PageSkeleton />;

  const header = (
    <PageHeader
      title="AI'dan kaç ziyaretçi geliyor?"
      description="ChatGPT, Perplexity, Gemini, Copilot ve Claude'dan sitene gelen ziyaretçiler, girdikleri sayfalar ve dönüşümler (Google Analytics 4)."
      actions={
        d.connected ? (
          <div className="flex gap-1.5" role="radiogroup" aria-label="Dönem">
            {[7, 28, 90].map((x) => (
              <button key={x} type="button" role="radio" aria-checked={days === x} onClick={() => setDays(x)} className={`h-8 rounded-[9px] px-3 text-[13px] font-medium ${days === x ? "bg-accent/5 text-ink shadow-[inset_0_0_0_1px_#BDB4FF]" : "text-sub shadow-[inset_0_0_0_1px_#E4E5E8] hover:text-ink"}`}>
                Son {x} gün
              </button>
            ))}
          </div>
        ) : undefined
      }
    />
  );

  if (!d.ready)
    return (
      <div className="space-y-6">
        {header}
        <Card>
          <EmptyBlock title="Google bağlantısı henüz açılmadı" description="Bu özellik için uygulamanın Google servis hesabı tanımlanmalı. Yönetici tanımladığında buradan bağlanabilirsin." />
        </Card>
      </div>
    );

  if (!d.connected)
    return (
      <div className="space-y-6">
        {header}
        <Card>
          <CardHeader title="Google Analytics'i bağla" subtitle="İki adım; şifre ya da Google girişi gerekmez." />
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-ink/80">
            <li>
              Bu e-postayı GA4 → Yönetici → <b>Mülk erişim yönetimi</b>'nden <b>Görüntüleyici</b> olarak ekle (Search Console için de Ayarlar → Kullanıcılar ve izinler):
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <code className="rounded-md bg-muted px-2 py-1 text-xs">{d.saEmail}</code>
                <button
                  type="button"
                  className={BTN2}
                  onClick={() => navigator.clipboard?.writeText(d.saEmail ?? "").then(() => (setCopied(true), setTimeout(() => setCopied(false), 2000))).catch(() => undefined)}
                >
                  {copied ? "Kopyalandı ✓" : "Kopyala"}
                </button>
              </div>
            </li>
            <li>
              <Link href="/integrations" className="font-medium text-accent hover:underline">Bağlantılar</Link> sayfasında "Google Analytics ve Search Console" kartına GA4 mülk kimliğini yaz ve kaydet.
            </li>
          </ol>
        </Card>
      </div>
    );

  const r = d.report;
  const maxDay = Math.max(1, ...(r?.daily.map((x) => x.sessions) ?? [1]));
  const clicks = d.gsc?.reduce((s, x) => s + x.clicks, 0) ?? null;
  return (
    <div className="space-y-6">
      {header}
      {d.gaError && <ErrorBlock message={d.gaError} />}
      {r && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="AI'dan gelen oturum" value={n(r.sessions)} hint={`Son ${d.days} gün`} />
            <StatCard label="Tüm trafikteki payı" value={r.share != null ? `%${(r.share * 100).toFixed(1)}` : "—"} />
            <StatCard label="Dönüşüm" value={n(r.keyEvents)} hint="GA4 önemli etkinlikler" />
            <StatCard label="Google tıklaması" value={clicks != null ? n(clicks) : "—"} hint={d.gscSite ? "Search Console" : "Search Console bağlı değil"} />
          </div>
          {r.sessions === 0 ? (
            <Card>
              <EmptyBlock title="Bu dönemde AI'dan gelen ziyaret yok" description="ChatGPT, Perplexity, Gemini gibi kaynaklardan ziyaret geldikçe burada görünür. GEO işlerini yaptıkça bu sayının artması beklenir." />
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader title="Motorlara göre" />
                <table className="mt-2 w-full text-sm">
                  <thead className="text-left text-xs text-sub"><tr><th className="py-1.5 font-medium">Motor</th><th className="text-right font-medium">Oturum</th><th className="text-right font-medium">Dönüşüm</th><th className="text-right font-medium">Dönüşüm oranı</th></tr></thead>
                  <tbody>
                    {r.engines.map((e) => (
                      <tr key={e.name} className="border-t border-border"><td className="py-2">{e.name}</td><td className="text-right tabular-nums">{n(e.sessions)}</td><td className="text-right tabular-nums">{n(e.keyEvents)}</td><td className="text-right tabular-nums">{e.sessions ? `%${((e.keyEvents / e.sessions) * 100).toFixed(1)}` : "—"}</td></tr>
                    ))}
                  </tbody>
                </table>
              </Card>
              <Card>
                <CardHeader title="Günlük AI ziyaretleri" />
                <div className="mt-3 flex h-28 items-end gap-[2px]" role="img" aria-label="Günlük AI oturumları">
                  {r.daily.map((x) => (
                    <div key={x.date} className="flex-1 rounded-t bg-accent/70" style={{ height: `${Math.max(2, (x.sessions / maxDay) * 100)}%` }} title={`${x.date}: ${x.sessions}`} />
                  ))}
                </div>
              </Card>
              <Card>
                <CardHeader title="AI'dan gelenlerin girdiği sayfalar" subtitle="Bu sayfalar AI cevaplarında kaynak gösteriliyor ya da öneriliyor; güncel ve dönüşüme hazır tut." />
                <table className="mt-2 w-full text-sm">
                  <thead className="text-left text-xs text-sub"><tr><th className="py-1.5 font-medium">Sayfa</th><th className="font-medium">Motorlar</th><th className="text-right font-medium">Oturum</th><th className="text-right font-medium">Dönüşüm</th></tr></thead>
                  <tbody>
                    {r.pages.map((p) => (
                      <tr key={p.page} className="border-t border-border"><td className="max-w-[22rem] truncate py-2">{p.page}</td><td className="text-xs text-sub">{p.engines.join(", ")}</td><td className="text-right tabular-nums">{n(p.sessions)}</td><td className="text-right tabular-nums">{n(p.keyEvents)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            </>
          )}
        </>
      )}
      {d.gscError && <ErrorBlock message={d.gscError} />}
    </div>
  );
}
