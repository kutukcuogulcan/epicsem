"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BTN1, INPUT } from "@/components/ui";

/** Şifreli paylaşım linki: şifre doğruysa sunucu çerez verir, sayfa yenilenip rapor açılır. */
export function SharePasswordGate({ token }: { token: string }) {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const r = await fetch(`/api/share/${encodeURIComponent(token)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    setBusy(false);
    if (r?.ok) return router.refresh();
    setErr(j.error ?? "Bağlantı hatası, tekrar dene.");
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-16 max-w-sm space-y-3 rounded-2xl border border-border bg-panel p-6">
      <h1 className="text-lg font-semibold">Bu rapor şifreli</h1>
      <p className="text-sm text-sub">Raporu görmek için paylaşan kişinin verdiği şifreyi gir.</p>
      <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} aria-label="Rapor şifresi" autoComplete="off" autoFocus required className={INPUT} />
      {err && <p role="alert" className="text-sm text-danger-ink">{err}</p>}
      <button type="submit" disabled={busy || !pw} className={`${BTN1} w-full`}>{busy ? "Kontrol ediliyor…" : "Raporu aç"}</button>
    </form>
  );
}
