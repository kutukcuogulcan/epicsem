"use client";

import { BTN1 } from "@/components/ui";
import { useEffect, useState } from "react";
import type { PerceptionAi, Stance } from "@/lib/perception-ai";
import { ENGINE_META } from "@/components/tool/MonitorBits";

const CARD = "rounded-2xl border border-border bg-panel shadow-[0_1px_2px_rgba(13,18,28,0.05)]";
const TONE: Record<Stance, string> = { olumlu: "bg-seo/10 text-seo-ink", nötr: "bg-muted text-sub", olumsuz: "bg-danger/10 text-danger-ink" };
const eng = (e: string) => ENGINE_META[e]?.name ?? e;

/** Marka algısı (AI): konu bazında markaların olumlu/nötr/olumsuz anlatılışı ve AI'ın markana çekinceleri — her biri cevaptan alıntıyla. */
export function PerceptionAiCard({ own }: { own: string }) {
  const [p, setP] = useState<PerceptionAi | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/geo/perception-ai")
      .then((r) => (r.ok ? r.json() : { perception: null }))
      .then((j) => setP(j.perception ?? null))
      .catch(() => setP(null));
  }, []);

  async function run() {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/geo/perception-ai", { method: "POST" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Analiz yapılamadı");
      setP(j.perception);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Analiz yapılamadı");
    } finally {
      setBusy(false);
    }
  }

  if (p === undefined) return null;
  if (!p)
    return (
      <div className={`${CARD} flex flex-wrap items-center justify-between gap-3 p-4`}>
        <div>
          <div className="text-sm font-semibold">Konu bazında karşılaştırma ve AI&apos;ın çekinceleri</div>
          <p className="mt-0.5 text-[13px] text-sub">Fiyat, kalite, hizmet… her konuda AI markanı rakiplerine göre nasıl anlatıyor; markana hangi itirazları yöneltiyor ve bunları nereden alıyor. Her bulgu cevaptan alıntıyla. Testten sonra kendiliğinden hazırlanır; birkaç dakika içinde burada görünür.</p>
          {err && <p className="mt-1 text-[13px] text-danger-ink">{err}</p>}
        </div>
        <button type="button" onClick={run} disabled={busy} className={BTN1}>
          {busy ? "Analiz ediliyor…" : "Şimdi analiz et (en fazla 3 AI sorgusu)"}
        </button>
      </div>
    );

  const val = (c: { score?: number; stance: Stance }) => c.score ?? { olumlu: 100, nötr: 50, olumsuz: 0 }[c.stance];
  return (
    <div className="space-y-4">
      <div className={`${CARD} p-4`}>
        <div className="text-sm font-semibold">Konulara göre AI seni nasıl anlatıyor?</div>
        <p className="mt-0.5 text-[13px] text-sub">Puan 0-100: AI o konuda ne kadar olumlu anlatıyor (açık övgü 100, sadece adı geçiyor 50, eleştiri 0). Yalnızca cevapta doğrulanan alıntılar sayılır.</p>
        {p.attributes.length === 0 ? (
          <p className="mt-3 text-[13px] text-sub">Cevaplarda markalar belirli konularda karşılaştırılmıyor.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {p.attributes.map((a) => {
              const me = a.brands.find((x) => x.brand === own);
              const others = a.brands.filter((x) => x.brand !== own);
              const avg = others.length ? Math.round(others.reduce((s, x) => s + val(x), 0) / others.length) : null;
              const top = others.length ? Math.max(...others.map(val)) : null;
              const verdict = !me ? "Bu konuda anılmıyorsun" : avg == null ? "Bu konuda yalnız sen anılıyorsun" : val(me) > avg ? "Rakiplerden olumlu anlatılıyorsun" : val(me) < avg ? "Rakiplerin gerisinde anlatılıyorsun" : "Rakiplerle aynı düzeyde";
              return (
                <li key={a.name} className="py-3 text-[13px]">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-medium text-ink">{a.name}</span>
                    <span className={`text-xs font-medium ${!me || (avg != null && val(me) < avg) ? "text-danger-ink" : "text-sub"}`}>{verdict}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-sub">
                    <span>Sen: <b className="text-ink">{me ? val(me) : "—"}</b>{me?.n ? ` (${me.n} cevap)` : ""}</span>
                    {avg != null && <span>Rakip ortalaması: <b className="text-ink">{avg}</b></span>}
                    {top != null && <span>En yüksek rakip: <b className="text-ink">{top}</b></span>}
                  </div>
                  {me && <p className="mt-1 text-xs text-sub">“{me.quote.replace(/\*\*|__/g, "")}” · {eng(me.engine)}</p>}
                  {others.length > 0 && (
                    <button type="button" onClick={() => setOpen(open === a.name ? null : a.name)} className="mt-1 text-xs text-accent hover:underline" aria-expanded={open === a.name}>
                      {open === a.name ? "Rakipleri gizle" : `Rakipleri gör (${others.length})`}
                    </button>
                  )}
                  {open === a.name && (
                    <ul className="mt-1 space-y-1">
                      {others.map((c) => (
                        <li key={c.brand} className="text-xs text-sub">
                          <span className={`mr-1.5 rounded px-1.5 py-0.5 font-medium ${TONE[c.stance]}`}>{val(c)}</span>
                          {c.brand}: “{c.quote.replace(/\*\*|__/g, "")}”
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className={`${CARD} p-4`}>
        <div className="text-sm font-semibold">AI&apos;ın {own} hakkındaki çekinceleri</div>
        {p.objections.length === 0 ? (
          <p className="mt-1 text-[13px] text-sub">Cevaplarda markana yönelik bir itiraz ya da çekince yok.</p>
        ) : (
          <ul className="mt-2 space-y-3">
            {p.objections.map((o, i) => (
              <li key={i} className="text-[13px]">
                <div className="font-medium text-danger-ink">
                  {o.text}
                  {o.count != null && o.of ? <span className="ml-2 text-xs font-normal text-sub">{o.count}/{o.of} cevapta · %{Math.round((o.count / o.of) * 100)}</span> : null}
                </div>
                <div className="text-sub">“{o.quote.replace(/\*\*|__/g, "")}” · {eng(o.engine)} · Soru: {o.prompt}</div>
                {o.sources.length > 0 && <div className="text-xs text-sub">Bu cevabın kaynakları: {o.sources.join(", ")}</div>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
