"use client";

import { useState } from "react";
import { BTN1, BTN2 } from "@/components/ui";

interface Link {
  token: string;
  expiresAt: string;
}
const url = (t: string) => `${window.location.origin}/paylas/${t}`;
const day = (iso: string) => new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" });

/** Raporu girişsiz, süreli ve iptal edilebilir bir linkle paylaş (salt okunur). */
export function ShareButton({ kind = "rapor" }: { kind?: "rapor" | "aylik" }) {
  const [open, setOpen] = useState(false);
  const [links, setLinks] = useState<Link[] | null>(null);
  const [days, setDays] = useState(30);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  async function toggle() {
    setOpen(!open);
    if (!open && !links) {
      const r = await fetch(`/api/share?kind=${kind}`).catch(() => null);
      setLinks(r?.ok ? (await r.json()).links : []);
    }
  }
  async function create() {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/share", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ days, kind }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Link oluşturulamadı");
      setLinks((l) => [j.link, ...(l ?? [])]);
      await copy(j.link.token);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Link oluşturulamadı");
    } finally {
      setBusy(false);
    }
  }
  async function copy(t: string) {
    await navigator.clipboard.writeText(url(t)).catch(() => undefined);
    setCopied(t);
  }
  async function revoke(t: string) {
    await fetch("/api/share", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: t }) });
    setLinks((l) => (l ?? []).filter((x) => x.token !== t));
  }

  return (
    <div className="relative" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <button type="button" onClick={toggle} aria-expanded={open} className={BTN2}>
        Paylaş
      </button>
      {open && (
        <div role="dialog" aria-label="Raporu linkle paylaş" className="fixed inset-x-4 top-20 z-30 rounded-2xl border border-border bg-panel p-4 text-left shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-[22rem]">
          <div className="text-sm font-semibold">{kind === "aylik" ? "Aylık raporu" : "Raporu"} linkle paylaş</div>
          <p className="mt-0.5 text-xs text-sub">Linki açan herkes giriş yapmadan raporu görür (salt okunur, her açılışta güncel). Süresi dolunca ya da iptal edince çalışmaz.</p>
          <div className="mt-3 flex items-center gap-2">
            <select value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Geçerlilik süresi" className="h-8 rounded-[10px] border border-border bg-panel px-2 text-sm outline-none">
              <option value={7}>7 gün</option>
              <option value={30}>30 gün</option>
              <option value={90}>90 gün</option>
            </select>
            <button type="button" onClick={create} disabled={busy} className={BTN1}>
              {busy ? "Oluşturuluyor…" : "Link oluştur ve kopyala"}
            </button>
          </div>
          {err && <p className="mt-2 text-xs text-danger-ink">{err}</p>}
          {links && links.length > 0 && (
            <ul className="mt-3 space-y-2 border-t border-border pt-3">
              {links.map((l) => (
                <li key={l.token} className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate text-sub">…/paylas/{l.token.slice(0, 8)}… · {day(l.expiresAt)}&apos;e kadar</span>
                  <span className="flex shrink-0 gap-2">
                    <button type="button" onClick={() => copy(l.token)} className="font-medium text-accent hover:underline">{copied === l.token ? "Kopyalandı ✓" : "Kopyala"}</button>
                    <button type="button" onClick={() => revoke(l.token)} className="font-medium text-danger-ink hover:underline">İptal et</button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
