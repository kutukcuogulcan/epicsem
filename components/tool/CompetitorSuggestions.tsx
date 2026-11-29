"use client";

import { useEffect, useState } from "react";
import type { CompetitorSuggestion } from "@/lib/competitor-suggest";

const CARD = "rounded-2xl border border-border bg-panel shadow-[0_1px_2px_rgba(13,18,28,0.05)]";

/** GEO → Rakipler: cevaplarda sık geçen ama takip edilmeyen markalar; "Rakip olarak ekle" eski testleri de yeniden sayar. */
export function CompetitorSuggestions({ onAdded }: { onAdded?: () => void }) {
  const [list, setList] = useState<CompetitorSuggestion[] | null>(null);
  const [full, setFull] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/geo/competitor-suggestions")
      .then((r) => (r.ok ? r.json() : { suggestions: [] }))
      .then((j) => {
        setList(j.suggestions ?? []);
        setFull(!!j.full);
      })
      .catch(() => setList([]));
  }, []);

  async function add(s: CompetitorSuggestion) {
    setBusy(s.domain);
    setErr(null);
    try {
      const r = await fetch("/api/project/competitors", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ add: { name: s.name, domain: s.domain } }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Eklenemedi");
      setList((l) => (l ?? []).filter((x) => x.domain !== s.domain));
      onAdded?.();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Eklenemedi");
    } finally {
      setBusy(null);
    }
  }

  if (!list?.length) return null;
  return (
    <div className={`${CARD} p-4`}>
      <div className="text-sm font-semibold">Takip etmediğin olası rakipler</div>
      <p className="mt-0.5 text-[13px] text-sub">Son testte AI cevaplarının kaynak gösterdiği ve adı cevaplarda geçen şirketler. Eklersen eski testler de bu rakiple yeniden sayılır; bilgi sitesiyse ekleme.</p>
      {err && <p className="mt-1 text-[13px] text-danger-ink">{err}</p>}
      <ul className="mt-3 divide-y divide-border">
        {list.map((s) => (
          <li key={s.domain} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <div className="text-[13px]">
              <span className="font-medium text-ink">{s.name}</span> <span className="text-sub">{s.domain}</span>
              <div className="text-xs text-sub">{s.mentioned} cevapta adı geçiyor · {s.cited} cevapta kaynak</div>
            </div>
            <button type="button" disabled={!!busy || full} onClick={() => add(s)} title={full ? "En fazla 8 rakip; Proje Ayarları'ndan birini çıkar" : undefined} className="h-8 rounded-[10px] border border-border px-3 text-sm font-medium hover:bg-[#fafafa] disabled:opacity-50">
              {busy === s.domain ? "Ekleniyor…" : "Rakip olarak ekle"}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
