"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BTN2, Card, CardHeader, EmptyBlock, ErrorBlock, PageHeader, PageSkeleton, StatCard } from "@/components/ui";
import type { Totals } from "@/lib/gsc-insights";

interface Row { key: string; clicks: number; impressions: number; position: number }
interface Resp {
  ready: boolean;
  saEmail: string | null;
  connected?: boolean;
  site?: string;
  days?: number;
  error?: string;
  range?: { start: string; end: string };
  current?: Totals;
  previous?: Totals | null;
  daily?: { date: string; clicks: number; impressions: number }[];
  queries?: Row[];
  pages?: Row[];
  quickWins?: { query: string; clicks: number; impressions: number; position: number }[];
  cannibalization?: { query: string; impressions: number; pages: { page: string; impressions: number; clicks: number; position: number }[] }[];
  brandTerm?: string;
  brand?: { brand: Totals; nonBrand: Totals };
}

const n = (v: number) => Math.round(v).toLocaleString("tr-TR");
const pct = (v: number) => `%${(v * 100).toFixed(1)}`;
const pos = (v: number) => v.toFixed(1).replace(".", ",");
const path = (u: string) => u.replace(/^https?:\/\/[^/]+/, "") || "/";

/** Önceki döneme göre değişim; sıra için düşüş iyidir. */
function delta(cur: number, prev: number | undefined, lowerIsBetter = false) {
  if (prev == null || !prev) return "Önceki dönem verisi yok";
  const ch = lowerIsBetter ? prev - cur : (cur - prev) / prev;
  const good = ch > 0;
  const txt = lowerIsBetter ? `${ch >= 0 ? "+" : ""}${pos(ch)} sıra` : `${ch >= 0 ? "+" : ""}${(ch * 100).toFixed(0)}%`;
  return <span className={good ? "text-emerald-700" : ch < 0 ? "text-red-700" : ""}>{txt} önceki döneme göre</span>;
}

function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="mt-2 overflow-x-auto">
      <table className="w-full min-w-[28rem] text-sm">
        <thead className="text-left text-xs text-sub"><tr>{head.map((h, i) => <th key={h} className={`py-1.5 font-medium ${i ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

/** Search Console trafik analizi: tıklama/gösterim trendi, sorgular, sayfalar, hızlı kazanımlar, yamyamlık, marka payı. */
export default function SearchConsolePage() {
  const [days, setDays] = useState(28);
  const [d, setD] = useState<Resp | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setD(null);
    setErr(null);
    fetch(`/api/search-console?days=${days}`)
      .then((r) => r.json())
      .then(setD)
      .catch(() => setErr("Veri alınamadı"));
  }, [days]);

  if (err) return <ErrorBlock message={err} />;
  if (!d) return <PageSkeleton />;

  const header = (
    <PageHeader
      title="Google'dan ne kadar trafik geliyor?"
      description="Search Console verisiyle tıklama, gösterim ve sıra; hangi sorgular ve sayfalar trafik getiriyor, nerede kolay kazanç var."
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
          <EmptyBlock title="Bu özellik henüz açılmadı" description="Search Console bağlantısı hazırlanıyor. Açıldığında sitenizi buradan iki adımda bağlayabileceksiniz." />
        </Card>
      </div>
    );

  if (!d.connected)
    return (
      <div className="space-y-6">
        {header}
        <Card>
          <CardHeader title="Search Console'u bağla" subtitle="İki adım; şifre ya da Google girişi gerekmez." />
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-ink/80">
            <li>
              Bu e-postayı Search Console → Ayarlar → <b>Kullanıcılar ve izinler</b>'den <b>Kısıtlı</b> kullanıcı olarak ekle:
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <code className="break-all rounded-md bg-muted px-2 py-1 text-xs">{d.saEmail}</code>
                <button type="button" className={BTN2} onClick={() => navigator.clipboard?.writeText(d.saEmail ?? "").then(() => (setCopied(true), setTimeout(() => setCopied(false), 2000))).catch(() => undefined)}>
                  {copied ? "Kopyalandı ✓" : "Kopyala"}
                </button>
              </div>
            </li>
            <li>
              <Link href="/integrations" className="font-medium text-accent hover:underline">Bağlantılar</Link> sayfasında "Google Analytics ve Search Console" kartına Search Console mülkünü yaz ve kaydet.
            </li>
          </ol>
        </Card>
      </div>
    );

  if (d.error || !d.current)
    return (
      <div className="space-y-6">
        {header}
        <ErrorBlock message={d.error ?? "Search Console okunamadı"} />
      </div>
    );

  const c = d.current;
  const p = d.previous ?? undefined;
  const maxDay = Math.max(1, ...(d.daily ?? []).map((x) => x.clicks));
  const b = d.brand;
  const brandShare = b && b.brand.clicks + b.nonBrand.clicks ? b.brand.clicks / (b.brand.clicks + b.nonBrand.clicks) : null;
  return (
    <div className="space-y-6">
      {header}
      <p className="text-xs text-sub">{d.site} · {d.range?.start} – {d.range?.end}</p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Tıklama" value={n(c.clicks)} hint={delta(c.clicks, p?.clicks)} />
        <StatCard label="Gösterim" value={n(c.impressions)} hint={delta(c.impressions, p?.impressions)} />
        <StatCard label="Tıklama oranı" value={pct(c.ctr)} hint={delta(c.ctr, p?.ctr)} />
        <StatCard label="Ortalama sıra" value={c.impressions ? pos(c.position) : "—"} hint={delta(c.position, p?.position, true)} />
      </div>
      {c.impressions === 0 ? (
        <Card>
          <EmptyBlock title="Bu dönemde Google'da gösterim yok" description="Site yeni eklendiyse Search Console verisinin gelmesi birkaç gün sürer." />
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader title="Günlük tıklama" />
            <div className="mt-3 flex h-28 items-end gap-[2px]" role="img" aria-label="Günlük Google tıklamaları">
              {(d.daily ?? []).map((x) => (
                <div key={x.date} className="flex-1 rounded-t bg-accent/70" style={{ height: `${Math.max(2, (x.clicks / maxDay) * 100)}%` }} title={`${x.date}: ${x.clicks} tıklama, ${x.impressions} gösterim`} />
              ))}
            </div>
          </Card>
          {!!d.quickWins?.length && (
            <Card>
              <CardHeader title="Hızlı kazanımlar" subtitle="4–20. sırada çok gösterim alan sorgular. Sayfayı bu sorguya göre güçlendirirsen ilk 3'e girip tıklama getirebilir." />
              <Table head={["Sorgu", "Gösterim", "Tıklama", "Sıra"]}>
                {d.quickWins.map((r) => (
                  <tr key={r.query} className="border-t border-border"><td className="max-w-[18rem] truncate py-2">{r.query}</td><td className="text-right tabular-nums">{n(r.impressions)}</td><td className="text-right tabular-nums">{n(r.clicks)}</td><td className="text-right tabular-nums">{pos(r.position)}</td></tr>
                ))}
              </Table>
            </Card>
          )}
          {!!d.cannibalization?.length && (
            <Card>
              <CardHeader title="Birbiriyle yarışan sayfalar" subtitle="Aynı sorguda birden çok sayfan gösteriliyor; Google hangisini öne çıkaracağını seçemiyor olabilir. Birini ana sayfa yap, diğerlerinden ona link ver ya da birleştir." />
              <ul className="mt-2 divide-y divide-border text-sm">
                {d.cannibalization.map((r) => (
                  <li key={r.query} className="py-2.5">
                    <div className="font-medium text-ink">{r.query} <span className="font-normal text-sub">· {n(r.impressions)} gösterim</span></div>
                    <ul className="mt-1 space-y-0.5 text-xs text-sub">
                      {r.pages.map((x) => <li key={x.page} className="truncate">{path(x.page)} · %{Math.round((x.impressions / r.impressions) * 100)} gösterim · sıra {pos(x.position)}</li>)}
                    </ul>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {b && brandShare != null && (
            <Card>
              <CardHeader title="Markalı ve markasız aramalar" subtitle={`Sorguda "${d.brandTerm}" geçenler markalı sayıldı. Markasız trafik, seni henüz tanımayanların bulduğu trafiktir.`} />
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div><div className="text-xs text-sub">Markalı</div><div className="text-lg font-medium tabular-nums">{n(b.brand.clicks)} tıklama</div><div className="text-xs text-sub">{pct(brandShare)} · {n(b.brand.impressions)} gösterim</div></div>
                <div><div className="text-xs text-sub">Markasız</div><div className="text-lg font-medium tabular-nums">{n(b.nonBrand.clicks)} tıklama</div><div className="text-xs text-sub">{pct(1 - brandShare)} · {n(b.nonBrand.impressions)} gösterim</div></div>
              </div>
              <p className="mt-2 text-xs text-sub">Google bazı sorguları gizlilik için göstermez; bu yüzden toplamlar üstteki tıklama sayısından az olabilir.</p>
            </Card>
          )}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader title="En çok trafik getiren sorgular" />
              <Table head={["Sorgu", "Tıklama", "Gösterim", "Sıra"]}>
                {(d.queries ?? []).map((r) => (
                  <tr key={r.key} className="border-t border-border"><td className="max-w-[14rem] truncate py-2">{r.key}</td><td className="text-right tabular-nums">{n(r.clicks)}</td><td className="text-right tabular-nums">{n(r.impressions)}</td><td className="text-right tabular-nums">{pos(r.position)}</td></tr>
                ))}
              </Table>
            </Card>
            <Card>
              <CardHeader title="En çok trafik getiren sayfalar" />
              <Table head={["Sayfa", "Tıklama", "Gösterim", "Sıra"]}>
                {(d.pages ?? []).map((r) => (
                  <tr key={r.key} className="border-t border-border"><td className="max-w-[14rem] truncate py-2" title={r.key}>{path(r.key)}</td><td className="text-right tabular-nums">{n(r.clicks)}</td><td className="text-right tabular-nums">{n(r.impressions)}</td><td className="text-right tabular-nums">{pos(r.position)}</td></tr>
                ))}
              </Table>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
