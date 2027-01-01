"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BTN1, BTN2, Card, CardHeader, EmptyBlock, ErrorBlock, PageHeader } from "@/components/ui";
import { MONTH_TR, parseKeywordList, seasonality, type KeywordTrend } from "@/lib/keyword-trends";

const fmt = (n: number) => n.toLocaleString("tr-TR");

function TrendBars({ months }: { months: KeywordTrend["months"] }) {
  const max = Math.max(1, ...months.map((m) => m.searches));
  return (
    <div className="mt-3 flex h-24 items-end gap-1" role="img" aria-label={months.map((m) => `${MONTH_TR[Number(m.ym.slice(5)) - 1]} ${m.ym.slice(0, 4)}: ${fmt(m.searches)}`).join(", ")}>
      {months.map((m) => (
        <div key={m.ym} className="flex flex-1 flex-col items-center gap-1" title={`${MONTH_TR[Number(m.ym.slice(5)) - 1]} ${m.ym.slice(0, 4)}: ${fmt(m.searches)} arama`}>
          <div className="w-full rounded-t bg-accent/70" style={{ height: `${Math.max(2, (m.searches / max) * 80)}px` }} />
          <span className="text-[10px] text-sub">{MONTH_TR[Number(m.ym.slice(5)) - 1].slice(0, 3)}</span>
        </div>
      ))}
    </div>
  );
}

/** Kelime Trendleri: kelimelerin son 12 ay Google arama hacmi ve mevsimselliği (Keyword Planner, ücretsiz). */
export default function KeywordTrendsPage() {
  const [text, setText] = useState("");
  const [ads, setAds] = useState<boolean | null>(null);
  const [rows, setRows] = useState<KeywordTrend[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/keywords/trends").then((r) => (r.ok ? r.json() : { adsAvailable: false })).then((d: { adsAvailable?: boolean }) => setAds(!!d.adsAvailable)).catch(() => setAds(false));
  }, []);

  async function run() {
    const keywords = parseKeywordList(text);
    if (!keywords.length) return;
    setLoading(true);
    setError(null);
    setRows(null);
    try {
      const r = await fetch("/api/keywords/trends", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ keywords }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Trend alınamadı");
      setRows(d.rows);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Trend alınamadı");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Kelime ne zaman aranıyor?" description="Son 12 ayın aylık Google arama hacmi: hangi ay zirve, hangi ay dip, son 3 ayda artıyor mu. İçeriği zirveden önce yayınla. Veri Google Keyword Planner'dan gelir, ücretsizdir." />
      <Card>
        <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); run(); }}>
          <label htmlFor="kt-q" className="text-sm font-medium text-ink">Kelimeler (en fazla 10, virgül ya da satır ile ayır)</label>
          <textarea id="kt-q" className="min-h-20 w-full rounded-[10px] border border-border bg-panel px-3 py-2 text-sm outline-none focus:border-[#BDB4FF]" value={text} onChange={(e) => setText(e.target.value)} placeholder={"imarlı arsa\nsatılık tarla"} maxLength={900} />
          <button type="submit" className={`${BTN1} h-9`} disabled={!ads || loading || !parseKeywordList(text).length}>{loading ? "Alınıyor…" : "Trendi göster"}</button>
        </form>
        {ads === false && (
          <div className="mt-3 flex flex-col gap-3 rounded-lg border border-border bg-muted px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <p className="text-ink/70">Aylık hacim Google Keyword Planner'dan okunur. Google Ads hesabını Bağlantılar'dan bağlayınca açılır (ücretsiz).</p>
            <Link href="/integrations" className={`${BTN2} shrink-0`}>Google Ads'i bağla</Link>
          </div>
        )}
      </Card>
      {error && <ErrorBlock message={error} />}
      {rows && !rows.length && <Card><EmptyBlock title="Veri dönmedi" description="Google bu kelimeler için aylık hacim vermedi. Yazımı kontrol et ya da daha genel bir kelime dene." /></Card>}
      {rows?.map((r) => {
        const s = seasonality(r.months);
        return (
          <Card key={r.keyword}>
            <CardHeader
              title={r.keyword}
              subtitle={r.avg != null ? `Aylık ortalama ${fmt(r.avg)} arama` : "Hacim verisi yok"}
              action={s.seasonal ? <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-700">Mevsimsel</span> : undefined}
            />
            {r.months.length ? (
              <>
                <TrendBars months={r.months} />
                <p className="mt-3 text-sm text-ink/80">
                  Zirve: <b>{s.peak}</b> · Dip: <b>{s.low}</b>
                  {s.change3m != null && <> · Son 3 ay: <b className={s.change3m > 0 ? "text-emerald-700" : s.change3m < 0 ? "text-red-700" : ""}>{s.change3m > 0 ? "+" : ""}%{s.change3m}</b></>}
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-sub">Google bu kelime için aylık dağılım vermedi.</p>
            )}
          </Card>
        );
      })}
    </div>
  );
}
