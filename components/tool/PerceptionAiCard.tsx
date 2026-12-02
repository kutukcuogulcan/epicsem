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
          <p className="mt-0.5 text-[13px] text-sub">Fiyat, kalite, hizmet… her konuda AI markanı rakiplerine göre nasıl anlatıyor; markana hangi itirazları yöneltiyor ve bunları nereden alıyor. Her bulgu cevaptan alıntıyla.</p>
          {err && <p className="mt-1 text-[13px] text-danger-ink">{err}</p>}
        </div>
        <button type="button" onClick={run} disabled={busy} className={BTN1}>
          {busy ? "Analiz ediliyor…" : "Analiz et (en fazla 3 AI sorgusu)"}
        </button>
      </div>
    );

  const brands = [...new Set([own, ...p.attributes.flatMap((a) => a.brands.map((b) => b.brand))])];
  return (
    <div className="space-y-4">
      <div className={`${CARD} p-4`}>
        <div className="text-sm font-semibold">Konulara göre AI markaları nasıl anlatıyor?</div>
        <p className="mt-0.5 text-[13px] text-sub">Puan 0-100: AI o konuda markayı ne kadar olumlu anlatıyor (olumlu 100, nötr 50, olumsuz 0; yalnızca cevapta doğrulanan alıntılar). Hücreye tıkla: alıntı. Boş: o konuda anılmadı.</p>
        {p.attributes.length === 0 ? (
          <p className="mt-3 text-[13px] text-sub">Cevaplarda markalar belirli konularda karşılaştırılmıyor.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead className="text-left text-xs text-sub">
                <tr>
                  <th className="py-1.5 pr-3 font-medium">Konu</th>
                  {brands.map((b) => <th key={b} className={`px-2 font-medium ${b === own ? "text-ink" : ""}`}>{b}{b === own ? " (sen)" : ""}</th>)}
                </tr>
              </thead>
              <tbody>
                {p.attributes.map((a) => (
                  <tr key={a.name} className="border-t border-border align-top">
                    <td className="py-2 pr-3 font-medium text-ink">{a.name}</td>
                    {brands.map((b) => {
                      const c = a.brands.find((x) => x.brand === b);
                      const id = `${a.name}|${b}`;
                      return (
                        <td key={b} className="px-2 py-2">
                          {c ? (
                            <button type="button" onClick={() => setOpen(open === id ? null : id)} className={`rounded-md px-2 py-0.5 text-xs font-medium ${TONE[c.stance]}`} aria-expanded={open === id}>
                              {c.score != null ? `${c.score}` : c.stance}
                              {c.n && c.n > 1 ? <span className="font-normal opacity-70"> · {c.n} cevap</span> : null}
                            </button>
                          ) : (
                            <span className="text-sub">—</span>
                          )}
                          {c && open === id && <p className="mt-1 max-w-[16rem] text-xs text-sub">“{c.quote}” <span className="whitespace-nowrap">· {eng(c.engine)}</span></p>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
                <div className="text-sub">“{o.quote}” · {eng(o.engine)} · Soru: {o.prompt}</div>
                {o.sources.length > 0 && <div className="text-xs text-sub">Bu cevabın kaynakları: {o.sources.join(", ")}</div>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
