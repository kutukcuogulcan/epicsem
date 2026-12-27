"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BTN1, BTN2, Card, CardHeader, EmptyBlock, ErrorBlock, PageHeader, PageSkeleton, StatCard } from "@/components/ui";
import type { AioResult } from "@/lib/aio";

interface Resp {
  ready: boolean;
  project: { name: string; domain: string } | null;
  keywords?: string[];
  limit?: number;
  rows?: { keyword: string; latest: AioResult; previous: AioResult | null }[];
  summary?: { keywords: number; aioShare: number; citedShare: number; mentionedShare: number; topSources: { domain: string; count: number }[] };
  suggestions?: string[];
}

const pct = (x: number) => `%${Math.round(x * 100)}`;
const day = (iso: string) => new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "short" });

/** Google AI Özeti: takip edilen kelimelerde AI özeti çıkıyor mu, markan anılıyor mu, siten kaynak mı, rakipler, klasik sıra. */
export default function GoogleAiPage() {
  const [d, setD] = useState<Resp | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<"save" | "run" | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = () =>
    fetch("/api/aio")
      .then((r) => r.json())
      .then((j: Resp) => {
        setD(j);
        setText((j.keywords ?? []).join("\n"));
      })
      .catch(() => setErr("Veri alınamadı"));
  useEffect(() => {
    load();
  }, []);

  async function save(list: string[]) {
    setBusy("save");
    setMsg(null);
    const r = await fetch("/api/aio", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ keywords: list }) });
    const j = await r.json().catch(() => ({}));
    setBusy(null);
    if (!r.ok) return setMsg(j.error ?? "Kaydedilemedi");
    await load();
    setMsg("Kelimeler kaydedildi.");
  }
  async function run() {
    setBusy("run");
    setMsg(null);
    const r = await fetch("/api/aio", { method: "POST" });
    const j = await r.json().catch(() => ({}));
    setBusy(null);
    if (!r.ok) return setMsg(j.error ?? "Ölçüm yapılamadı");
    setMsg(`${j.measured} kelime ölçüldü.${j.stoppedForQuota ? " Aylık Google sorgusu kotan doldu, kalanlar ölçülmedi." : ""}${j.errors?.length ? ` Hata: ${j.errors[0]}` : ""}`);
    window.dispatchEvent(new Event("epicsem:usage-changed"));
    await load();
  }

  if (err) return <ErrorBlock message={err} />;
  if (!d) return <PageSkeleton />;

  const header = <PageHeader title="Google'ın AI özetinde var mısın?" description="Takip ettiğin kelimelerde Google'ın en üstteki AI özeti çıkıyor mu, markan geçiyor mu, siten kaynak gösteriliyor mu, rakip kim; yanında klasik Google sıran." />;
  if (!d.ready)
    return (
      <div className="space-y-6">
        {header}
        <Card>
          <EmptyBlock title="Google AI Özeti için SerpApi bağlantısı gerekli" description="Google sonuçları ve AI özeti SerpApi ile okunur (kelime başına 1–2 arama). Anahtarı Bağlantılar'dan ekleyince ölçüm başlar." action={<Link href="/integrations" className={BTN2}>SerpApi'yi bağla</Link>} />
        </Card>
      </div>
    );
  if (!d.project) return <div className="space-y-6">{header}<Card><EmptyBlock title="Önce siteni ekle" description="Siteni tanıyalım, takip edilecek kelimeleri biz önerelim." action={<Link href="/onboarding" className="text-sm font-medium text-accent hover:underline">Kuruluma başla →</Link>} /></Card></div>;

  const list = text.split("\n").map((x) => x.trim()).filter(Boolean);
  const s = d.summary!;
  const rows = [...(d.rows ?? [])].sort((a, b) => Number(b.latest.hasAio) - Number(a.latest.hasAio) || (a.latest.ownRef ?? 99) - (b.latest.ownRef ?? 99));
  return (
    <div className="space-y-6">
      {header}

      {rows.length > 0 && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard label="AI özeti çıkan kelime" value={pct(s.aioShare)} hint={`${s.keywords} kelimeden`} />
          <StatCard label="Kaynak gösterildiğin" value={pct(s.citedShare)} hint="AI özeti çıkanlarda" />
          <StatCard label="Markanın geçtiği" value={pct(s.mentionedShare)} hint="AI özeti metninde" />
          <StatCard label="Son ölçüm" value={day(rows[0].latest.checkedAt)} hint="Haftalık otomatik" />
        </div>
      )}

      <Card>
        <CardHeader
          title="Takip edilen kelimeler"
          subtitle={`Her satıra bir kelime. Paketinde en fazla ${d.limit} kelime. Her hafta otomatik ölçülür.`}
          action={
            <button type="button" onClick={run} disabled={busy !== null || !(d.keywords ?? []).length} className={BTN1}>
              {busy === "run" ? "Ölçülüyor…" : "Şimdi ölç"}
            </button>
          }
        />
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} aria-label="Takip edilen kelimeler" placeholder={"aidatsız kredi kartı\nen iyi kedi maması"} className="mt-3 w-full rounded-[10px] border border-border bg-panel p-3 text-sm outline-none focus:border-[#BDB4FF]" />
        {!!d.suggestions?.length && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-sub">GEO konularından öneriler:</span>
            {d.suggestions.slice(0, 12).map((x) => (
              <button key={x} type="button" onClick={() => setText((t) => (t.trim() ? `${t.trim()}\n${x}` : x))} className="rounded-full border border-border px-2.5 py-1 hover:border-accent/40 hover:text-accent">
                + {x}
              </button>
            ))}
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => save(list)} disabled={busy !== null} className={BTN2}>
            {busy === "save" ? "Kaydediliyor…" : `Kaydet (${list.length}/${d.limit})`}
          </button>
          {msg && <span className="text-sm text-sub">{msg}</span>}
        </div>
      </Card>

      {rows.length === 0 ? (
        <Card>
          <EmptyBlock title="Henüz ölçüm yok" description="Kelimeleri kaydedip 'Şimdi ölç'e bas; sonuçlar bir iki dakikada gelir." />
        </Card>
      ) : (
        <Card>
          <CardHeader title="Kelimelere göre" subtitle="Kaynak sırası: AI özetinde kaçıncı kaynak olduğun. Kaynak olmadığın kelimeler GEO → Özet yapılacaklarına eklenir." />
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-left text-xs text-sub">
                <tr>
                  <th className="py-1.5 font-medium">Kelime</th>
                  <th className="font-medium">AI özeti</th>
                  <th className="font-medium">Markan</th>
                  <th className="font-medium">Kaynak sıran</th>
                  <th className="font-medium">Rakip kaynaklar</th>
                  <th className="text-right font-medium">Google sıran</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ keyword, latest: r, previous: p }) => (
                  <tr key={keyword} className="border-t border-border align-top">
                    <td className="py-2 pr-3 font-medium text-ink">{keyword}</td>
                    <td className="pr-3">{r.hasAio ? "Var" : <span className="text-sub">Yok</span>}</td>
                    <td className="pr-3">{!r.hasAio ? "—" : r.mentioned ? <span className="text-seo-ink">Geçiyor</span> : <span className="text-danger-ink">Geçmiyor</span>}</td>
                    <td className="pr-3 tabular-nums">
                      {r.ownRef != null ? `${r.ownRef}. kaynak` : r.hasAio ? <span className="text-danger-ink">Değilsin</span> : "—"}
                      {p && p.ownRef !== r.ownRef && <span className="ml-1 text-xs text-sub">(önce {p.ownRef ?? "yok"})</span>}
                    </td>
                    <td className="pr-3 text-xs text-sub">{r.rivalRefs.join(", ") || (r.hasAio ? "—" : "")}</td>
                    <td className="text-right tabular-nums">
                      {r.ownRank ?? <span className="text-sub">20+</span>}
                      {p && p.ownRank !== r.ownRank && p.ownRank != null && r.ownRank != null && <span className={`ml-1 text-xs ${r.ownRank < p.ownRank ? "text-seo-ink" : "text-danger-ink"}`}>{r.ownRank < p.ownRank ? "↑" : "↓"}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {!!s.topSources.length && (
        <Card>
          <CardHeader title="AI özetinde en çok kaynak gösterilen siteler" subtitle="Bu sitelerde yer almak, Google'ın AI özetinde görünme şansını artırır." />
          <ul className="mt-2 space-y-1 text-sm">
            {s.topSources.map((x) => (
              <li key={x.domain} className="flex justify-between border-t border-border py-1.5 first:border-0">
                <span>{x.domain}</span>
                <span className="tabular-nums text-sub">{x.count} kelimede</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
