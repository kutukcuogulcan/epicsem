"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { OwnCitationRow } from "@/lib/own-citations";

const ENGINE: Record<string, string> = { openai: "ChatGPT", anthropic: "Claude", google: "Gemini", perplexity: "Perplexity", google_aio: "Google AI Overviews" };

/** Sitenin hangi sayfaları AI cevaplarında kaynak gösteriliyor; son 30 gün / önceki 30 gün (GEO testlerinden). */
export default function OwnCitationsCard({ site }: { site: string }) {
  const [d, setD] = useState<{ hasRuns: boolean; pages: OwnCitationRow[]; answers30: number } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [losing, setLosing] = useState(false);
  const [all, setAll] = useState(false);

  useEffect(() => {
    if (!site) return;
    setD(null);
    setErr(null);
    fetch(`/api/geo/own-citations?domain=${encodeURIComponent(site)}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Okunamadı");
        setD(j);
      })
      .catch((e) => setErr(e instanceof Error ? e.message : "Okunamadı"));
  }, [site]);

  const list = d ? d.pages.filter((p) => !losing || p.losing) : [];
  const shown = all ? list : list.slice(0, 10);
  const losingN = d?.pages.filter((p) => p.losing).length ?? 0;

  return (
    <div className="rounded-2xl border border-border bg-panel p-5 shadow-[0_1px_2px_rgba(13,18,28,0.05)]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">AI cevaplarında kaynak gösterilen sayfaların</h2>
          <p className="mt-0.5 text-xs text-sub">GEO testlerindeki AI cevaplarından sayılır; her cevap bir sayfayı bir kez sayar. Son 30 gün, önceki 30 günle karşılaştırılır.</p>
        </div>
        {losingN > 0 && (
          <button type="button" onClick={() => setLosing((v) => !v)} className={`rounded-full border px-3 py-1 text-xs font-medium ${losing ? "border-ink bg-ink text-white" : "border-border text-ink/70 hover:border-ink/30"}`}>
            Alıntı kaybedenler ({losingN})
          </button>
        )}
      </div>
      {err ? (
        <p className="mt-3 text-sm text-danger-ink">{err}</p>
      ) : !d ? (
        <p className="mt-3 text-sm text-sub">Okunuyor…</p>
      ) : !d.hasRuns ? (
        <p className="mt-3 text-sm text-sub">
          Son 60 günde bu site için GEO testi yok.{" "}
          <Link href="/geo" className="font-medium text-accent hover:underline">İlk testi çalıştır →</Link>
        </p>
      ) : !d.pages.length ? (
        <p className="mt-3 text-sm text-sub">Son 60 gündeki {d.answers30.toLocaleString("tr-TR")} AI cevabının hiçbirinde senin sayfan kaynak gösterilmedi.</p>
      ) : (
        <>
          <div className="mt-3 overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[520px] text-[13px]">
              <thead>
                <tr className="border-b border-border bg-[#fafafa] text-left text-xs text-sub">
                  <th className="px-3 py-2 font-medium">Sayfa</th>
                  <th className="px-3 py-2 text-right font-medium">Son 30 gün</th>
                  <th className="px-3 py-2 text-right font-medium">Önceki 30</th>
                  <th className="px-3 py-2 text-right font-medium">Değişim</th>
                  <th className="px-3 py-2 font-medium">Motor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {shown.map((p) => (
                  <tr key={p.url}>
                    <td className="max-w-[280px] truncate px-3 py-2">
                      <a href={`https://${p.url}`} target="_blank" rel="noreferrer" className="font-medium text-ink/80 hover:text-accent">{p.url.replace(/^[^/]+/, "") || "/"}</a>
                      {p.losing && <span className="ml-2 rounded bg-danger/10 px-1.5 py-0.5 text-xs font-medium text-danger-ink">kaybediyor</span>}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold tabular-nums">{p.last30}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-sub">{p.prev30}</td>
                    <td className={`px-3 py-2 text-right tabular-nums ${p.change > 0 ? "text-seo-ink" : p.change < 0 ? "text-danger-ink" : "text-sub"}`}>{p.change > 0 ? `+${p.change}` : p.change}</td>
                    <td className="px-3 py-2 text-xs text-sub">{p.engines.map((e) => ENGINE[e] ?? e).join(", ") || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-sub">
            Son 30 günde {d.answers30.toLocaleString("tr-TR")} AI cevabı ölçüldü. Sayılar ne zaman ve hangi motorda değiştiğini gösterir, nedenini değil.
            {list.length > 10 && (
              <button type="button" onClick={() => setAll((v) => !v)} className="ml-2 font-medium text-accent hover:underline">
                {all ? "Daha az göster" : `Tüm ${list.length} sayfayı göster`}
              </button>
            )}
          </p>
        </>
      )}
    </div>
  );
}
