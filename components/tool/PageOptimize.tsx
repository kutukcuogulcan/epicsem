"use client";

import { useState } from "react";
import type { PageEdit } from "@/lib/page-optimize";
import { BTN1, BTN2, Card, CardHeader } from "@/components/ui";

/** Sayfa karşılaştırma → AI ile somut düzenleme önerileri: nereye, hangi başlıkla, hangi metin; gerekçesi rakipten alıntı. */
export function PageOptimize({ rival, own }: { rival: string; own: string }) {
  const [edits, setEdits] = useState<PageEdit[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState<number | null>(null);

  async function run() {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/geo/page-compare/optimize", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rival, own }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Öneri çıkarılamadı");
      setEdits(j.edits);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Öneri çıkarılamadı");
    } finally {
      setBusy(false);
    }
  }

  async function copy(i: number, e: PageEdit) {
    await navigator.clipboard.writeText(`${e.heading}\n\n${e.draft}`).catch(() => undefined);
    setCopied(i);
  }

  return (
    <Card>
      <CardHeader
        title="Sayfanı nasıl düzeltmelisin?"
        subtitle="AI iki sayfayı okuyup somut düzenlemeler önerir: nereye, hangi başlıkla, hangi metin. Taslak yalnızca senin sayfandaki ve proje bilgilerindeki bilgiyle yazılır; sayfanda olmayan rakamlar [NEEDS: doğrula] ile işaretlenir."
        action={!edits && <button type="button" onClick={run} disabled={busy} className={BTN1}>{busy ? "Okunuyor…" : "Öneri çıkar (1 AI sorgusu)"}</button>}
      />
      {err && <p className="mt-2 text-sm text-danger-ink">{err}</p>}
      {edits && edits.length === 0 && <p className="mt-3 text-sm text-sub">Rakip sayfadan kanıtlanabilen bir eksik bulunamadı.</p>}
      {edits && edits.length > 0 && (
        <ol className="mt-3 space-y-4">
          {edits.map((e, i) => (
            <li key={i} className="rounded-xl border border-border p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="text-sm">
                  <span className={`mr-2 rounded px-1.5 py-0.5 text-xs font-medium ${e.kind === "ekle" ? "bg-seo/10 text-seo-ink" : "bg-warn/10 text-warn-ink"}`}>{e.kind === "ekle" ? "Ekle" : "Değiştir"}</span>
                  <span className="font-medium text-ink">{e.heading || "Bölüm"}</span>
                  {e.where && <span className="text-sub"> · {e.where}</span>}
                </div>
                <button type="button" onClick={() => copy(i, e)} className={BTN2}>{copied === i ? "Kopyalandı ✓" : "Kopyala"}</button>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm text-ink">
                {e.draft.split(/(\[NEEDS:[^\]]*\])/).map((part, k) => (part.startsWith("[NEEDS:") ? <mark key={k} className="rounded bg-warn/15 px-1 text-warn-ink">{part}</mark> : part))}
              </p>
              {e.why && <p className="mt-2 text-xs text-sub">Neden: {e.why}</p>}
              <p className="mt-1 text-xs text-sub">Rakipte: “{e.rivalQuote}”</p>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
