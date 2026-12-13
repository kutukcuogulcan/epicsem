"use client";

import { Fragment, useState, type ReactNode } from "react";
import { BTN1, BTN2, Card, INPUT } from "@/components/ui";
import { useStoredString } from "@/lib/use-agency-name";
import { KINDS, itemKey, missingBlocks, move, sanitizeLayout, type BlockId, type LayoutKind, type ReportLayout } from "@/lib/report-layout";


/** Rapor blokları düzene göre basılır; düzenleme modunda her blokta taşı/kaldır, üstte şablon / blok ekle / not ekle / kaydet. */
export function ReportBlocks({ layout, setLayout, editing, blocks, shared, kind = "rapor", suggest = [] }: { layout: ReportLayout; setLayout: (l: ReportLayout) => void; editing: boolean; blocks: Partial<Record<BlockId, React.ReactNode>>; shared: boolean; kind?: LayoutKind; /** Not için öneri satırları (kayıtlı AI önerileri / açık işler; yeni sorgu yok). */ suggest?: string[] }) {
  const { blocks: LABELS, templates: TEMPLATES } = KINDS[kind];
  const [mine, setMine] = useStoredString(kind === "aylik" ? "epicsem-monthly-template" : "epicsem-report-template");
  const [saved, setSaved] = useState<"idle" | "busy" | "ok" | string>("idle");
  const visible = layout.filter((x) => !(shared && x.id === "analist"));

  async function save() {
    setSaved("busy");
    const r = await fetch("/api/geo/report", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ layout, kind }) }).catch(() => null);
    setSaved(r?.ok ? "ok" : "Kaydedilemedi, tekrar dene.");
  }
  const edit = (l: ReportLayout) => {
    setLayout(l);
    setSaved("idle");
  };
  function applyTemplate(v: string) {
    if (v === "benim") {
      try {
        return edit(sanitizeLayout(JSON.parse(mine), kind));
      } catch {
        return setMine(""); // bozuk kayıt: unut
      }
    }
    if (TEMPLATES[v]) edit(TEMPLATES[v].layout);
  }

  if (!editing)
    return (
      <>
        {visible.map((x) =>
          x.id === "not" ? (
            x.text.trim() && (
              <Card key={itemKey(x)}>
                {x.title && <h2 className="text-base font-semibold text-ink">{x.title}</h2>}
                {x.text && <p className="mt-1 whitespace-pre-line text-sm text-ink">{x.text}</p>}
              </Card>
            )
          ) : (
            <Fragment key={x.id}>{blocks[x.id]}</Fragment>
          ),
        )}
      </>
    );

  const missing = missingBlocks(layout, kind);
  return (
    <>
      <div role="region" aria-label="Rapor düzenleyici" className="z-20 flex flex-wrap md:sticky md:top-2 items-center gap-2 rounded-2xl border border-accent/30 bg-panel p-3 shadow-sm print:hidden">
        <select value="" onChange={(e) => applyTemplate(e.target.value)} aria-label="Şablon uygula" className={`${INPUT.replace("w-full", "")} h-8 w-40`}>
          <option value="">Şablon uygula…</option>
          {Object.entries(TEMPLATES).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}
          {mine && <option value="benim">Benim şablonum</option>}
        </select>
        <select value="" onChange={(e) => e.target.value && edit([...layout, { id: e.target.value as BlockId }])} disabled={!missing.length} aria-label="Blok ekle" className={`${INPUT.replace("w-full", "")} h-8 w-44`}>
          <option value="">{missing.length ? "Blok ekle…" : "Tüm bloklar ekli"}</option>
          {missing.map((id) => <option key={id} value={id}>{LABELS[id]}</option>)}
        </select>
        <button type="button" onClick={() => edit([...layout, { id: "not", key: Date.now().toString(36), title: "Not", text: "" }])} className={BTN2}>Not ekle</button>
        <button type="button" onClick={() => setMine(JSON.stringify(layout))} title="Bu düzeni bu tarayıcıda şablon olarak sakla" className={BTN2}>Şablon olarak kaydet</button>
        <span className="ml-auto flex items-center gap-2">
          {saved === "ok" && <span role="status" className="text-xs text-seo-ink">Kaydedildi ✓</span>}
          {saved !== "idle" && saved !== "ok" && saved !== "busy" && <span role="alert" className="text-xs text-danger-ink">{saved}</span>}
          <button type="button" onClick={save} disabled={saved === "busy"} className={BTN1}>{saved === "busy" ? "Kaydediliyor…" : "Düzeni kaydet"}</button>
        </span>
        <p className="w-full text-xs text-sub">Kaydedince sabitlenmemiş paylaşım linkleri yeni düzeni hemen gösterir; sabit linklerde &quot;Güncelle&quot;ye bas.</p>
      </div>
      {layout.map((x, i) => (
        <section key={itemKey(x)} aria-label={x.id === "not" ? `Not: ${x.title}` : LABELS[x.id]} className="rounded-2xl border border-dashed border-accent/40 p-2">
          <div className="mb-2 flex items-center gap-2 px-1 text-xs">
            <span className="font-medium text-sub">{x.id === "not" ? "Not" : LABELS[x.id]}</span>
            <span className="ml-auto flex gap-1">
              <button type="button" onClick={() => edit(move(layout, i, -1))} disabled={i === 0} aria-label="Yukarı taşı" className="rounded px-2 py-0.5 hover:bg-muted disabled:opacity-40">↑</button>
              <button type="button" onClick={() => edit(move(layout, i, 1))} disabled={i === layout.length - 1} aria-label="Aşağı taşı" className="rounded px-2 py-0.5 hover:bg-muted disabled:opacity-40">↓</button>
              <button type="button" onClick={() => edit(layout.filter((_, j) => j !== i))} aria-label="Bloğu kaldır" className="rounded px-2 py-0.5 text-danger-ink hover:bg-muted">Kaldır</button>
            </span>
          </div>
          {x.id === "not" ? (
            <Card>
              <input value={x.title} onChange={(e) => edit(layout.map((y, j) => (j === i ? { ...x, title: e.target.value.slice(0, 120) } : y)))} aria-label="Not başlığı" className={`${INPUT} font-semibold`} />
              <textarea value={x.text} onChange={(e) => edit(layout.map((y, j) => (j === i ? { ...x, text: e.target.value.slice(0, 4000) } : y)))} aria-label="Not metni" rows={4} placeholder="Ör. ilk ay yapacağımız üç iş…" className={`${INPUT} mt-2 h-auto py-2`} />
              {suggest.length > 0 && (
                <button type="button" onClick={() => edit(layout.map((y, j) => (j === i ? { ...x, text: [x.text.trim(), suggest.map((t, n) => `${n + 1}. ${t}`).join("\n")].filter(Boolean).join("\n\n").slice(0, 4000) } : y)))} title="Kayıtlı AI önerilerini ve açık işleri notun sonuna ekler; sonra düzenleyebilirsin" className="mt-2 text-xs font-medium text-accent hover:underline">
                  {x.text.trim() ? "Önerileri ekle" : "Öneriden doldur"} ({suggest.length} iş)
                </button>
              )}
            </Card>
          ) : (
            blocks[x.id] ?? null
          )}
        </section>
      ))}
    </>
  );
}

/** Raporun "Hazırlayan" alanı (ajans adı; PDF'te ve paylaşımda görünür). Sahip görünümünde, yazdırırken gizli. */
export function AgencyField({ value, onChange, children }: { value: string; onChange: (v: string) => void; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-sub print:hidden">
      {children}
      <label className="flex flex-wrap items-center gap-2">
        Hazırlayan
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="Ajans adın (isteğe bağlı)" className={`${INPUT.replace("w-full", "")} h-8 w-72 max-w-full`} />
      </label>
    </div>
  );
}
