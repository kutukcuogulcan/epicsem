"use client";

import { useEffect, useState } from "react";

interface Schedule {
  active: boolean;
  intervalDays: number;
  lastAutoAt: string | null;
  lastError: string | null;
  prompts?: { text: string; topic: string }[] | null;
}

const fmt = (iso: string) => new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** GEO sayfasında otomatik izleme: aç/duraklat, sıklık, sabit soru sayısı (eski Marka Monitörleri sayfasındaki ayar). */
export function MonitorScheduleBar({ domain, promptTotal, engineCount, lastRunAt }: { domain: string; promptTotal: number; engineCount: number; lastRunAt: string | null }) {
  const [sch, setSch] = useState<Schedule | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setSch(undefined);
    fetch(`/api/brand-monitors/schedule?domain=${encodeURIComponent(domain)}`)
      .then((r) => (r.ok ? r.json() : { schedule: null }))
      .then((j) => setSch(j.schedule ?? null))
      .catch(() => setSch(null));
  }, [domain]);

  async function save(p: { active?: boolean; intervalDays?: number; promptCount?: number }) {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/brand-monitors/schedule", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domain, ...p }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Kaydedilemedi");
      setSch(j.schedule);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Kaydedilemedi");
    } finally {
      setBusy(false);
    }
  }

  if (sch === undefined) return null;
  const active = !!sch?.active;
  const every = sch?.intervalDays ?? 7;
  const tracked = sch?.prompts?.length ?? Math.min(5, promptTotal);
  const queries = tracked * Math.max(1, engineCount);
  const nextAt = lastRunAt ? new Date(new Date(lastRunAt).getTime() + every * 864e5) : null;
  const select = "h-8 rounded-[10px] border border-border bg-panel px-2 text-sm outline-none";

  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${active ? "border-border bg-panel" : "border-warn/30 bg-warn/5"}`}>
      <div className="flex items-start gap-2.5">
        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${active ? "bg-seo" : "bg-warn-ink"}`} />
        <div>
          <div className={`text-sm font-medium ${active ? "" : "text-warn-ink"}`}>{active ? "Otomatik izleme açık" : "Otomatik izleme kapalı"}</div>
          <div className="text-xs text-sub">
            {active
              ? `Her ${every === 1 ? "gün" : `${every} günde bir`} aynı ${tracked} soru sorulur · sonraki ${nextAt && nextAt.getTime() > Date.now() ? fmt(nextAt.toISOString()) : "sıradaki kontrolde"} · çalışma başına ${queries} AI sorgusu`
              : `Açınca en önemli ${tracked} soru (kaybedilen ve rakibin önde olduğu) düzenli sorulur; trend ve kazanım/kayıplar böyle oluşur (çalışma başına ${queries} AI sorgusu).`}
            {sch?.lastError && <span className="text-danger-ink"> · son otomatik çalışma hatası: {sch.lastError}</span>}
            {err && <span className="text-danger-ink"> · {err}</span>}
          </div>
          {active && sch?.prompts?.length ? (
            <details className="mt-1 text-xs text-sub">
              <summary className="cursor-pointer">İzlenen {sch.prompts.length} soru</summary>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">{sch.prompts.map((q) => <li key={q.text}>{q.text}</li>)}</ul>
            </details>
          ) : null}
        </div>
      </div>
      {active ? (
        <div className="flex items-center gap-2">
          <select value={tracked} disabled={busy} aria-label="İzlenen soru sayısı" onChange={(e) => save({ promptCount: Number(e.target.value) })} className={select}>
            {[5, 10, 20].map((n) => (
              <option key={n} value={n} disabled={n > promptTotal && n !== 5}>
                {n} soru
              </option>
            ))}
          </select>
          <select value={every} disabled={busy} aria-label="Sıklık" onChange={(e) => save({ intervalDays: Number(e.target.value) })} className={select}>
            <option value={1}>Günlük</option>
            <option value={3}>3 günde bir</option>
            <option value={7}>Haftalık</option>
            <option value={14}>2 haftada bir</option>
            <option value={30}>Aylık</option>
          </select>
          <button type="button" disabled={busy} onClick={() => save({ active: false })} className="h-8 rounded-[10px] border border-border px-3 text-sm font-medium hover:bg-[#fafafa] disabled:opacity-50">
            Duraklat
          </button>
        </div>
      ) : (
        <button type="button" disabled={busy} onClick={() => save({ active: true })} className="text-sm font-medium text-accent underline disabled:opacity-50">
          ▶ İzlemeyi başlat
        </button>
      )}
    </div>
  );
}
