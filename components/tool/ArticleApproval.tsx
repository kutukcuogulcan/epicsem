"use client";

import { useState } from "react";
import { Card } from "@/components/ui";

/** Müşterinin onay / değişiklik isteği formu. PDF'te gizlenir. */
export function ArticleApproval({ token }: { token: string }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function send(decision: "onay" | "degisiklik") {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/share/approve", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, decision, note: note.trim() || undefined }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error ?? "Gönderilemedi");
      setDone(decision === "onay" ? "Teşekkürler, yazıyı onayladınız." : "Teşekkürler, değişiklik isteğiniz iletildi.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gönderilemedi");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="share-tools space-y-3 bg-accent/5">
      {done ? (
        <p role="status" className="text-sm font-medium text-ink">{done} Fikrinizi değiştirirseniz yeniden gönderebilirsiniz.</p>
      ) : (
        <div className="text-sm font-medium text-ink">Yazıyı onaylıyor musunuz?</div>
      )}
      <label className="block text-xs text-sub" htmlFor="onay-not">Notunuz (değişiklik istiyorsanız zorunlu)</label>
      <textarea id="onay-not" value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} rows={3} className="w-full rounded-lg border border-border bg-panel px-3 py-2 text-sm outline-none focus:border-accent" placeholder="ör. 2. bölümde fiyat bilgisini çıkaralım." />
      {err && <p role="alert" className="text-sm text-danger-ink">{err}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => send("onay")} className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50">Onaylıyorum</button>
        <button type="button" disabled={busy || !note.trim()} onClick={() => send("degisiklik")} className="rounded-lg border border-border bg-panel px-4 py-2 text-sm font-medium text-ink hover:border-ink/30 disabled:opacity-50">Değişiklik istiyorum</button>
      </div>
    </Card>
  );
}
