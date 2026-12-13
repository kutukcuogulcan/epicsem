"use client";

import { useState } from "react";
import { BTN1, BTN2, INPUT } from "@/components/ui";
import { useAgencyName, useStoredString } from "@/lib/use-agency-name";
import { LOGO_MAX_CHARS, isValidShareLogo, shareColorOk } from "@/lib/share-brand";

interface Link {
  token: string;
  expiresAt: string;
  locked?: boolean;
  whiteLabel?: boolean;
  frozenAt?: string | null;
  views?: number;
  lastViewedAt?: string | null;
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
  const [password, setPassword] = useState("");
  const [agency, setAgency] = useAgencyName();
  const [whiteLabel, setWhiteLabel] = useState(false);
  const [frozen, setFrozen] = useState(true);
  const [refreshing, setRefreshing] = useState<string | null>(null);
  const [logo, setLogo] = useStoredString("epicsem-agency-logo");
  const [color, setColor] = useStoredString("epicsem-agency-color");
  const colorBad = !!color && !shareColorOk(color);

  function pickLogo(f: File | undefined) {
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      const v = String(rd.result);
      if (v.length > LOGO_MAX_CHARS) return setErr("Logo 110 KB'ı geçmemeli.");
      if (!isValidShareLogo(v)) return setErr("Logo PNG, JPG ya da WebP olmalı.");
      setErr(null);
      setLogo(v);
    };
    rd.readAsDataURL(f);
  }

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
      const r = await fetch("/api/share", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ days, kind, password: password || undefined, agency: agency.trim() || undefined, whiteLabel, logo: logo || undefined, color: color || undefined, frozen }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Link oluşturulamadı");
      setLinks((l) => [j.link, ...(l ?? [])]);
      setPassword("");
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
  async function setFrozenFor(t: string, f: boolean) {
    setRefreshing(t);
    const r = await fetch("/api/share", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: t, frozen: f }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    setRefreshing(null);
    if (!r?.ok) return setErr(j.error ?? "Güncellenemedi");
    setLinks((l) => (l ?? []).map((x) => (x.token === t ? { ...x, frozenAt: j.frozenAt } : x)));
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
          <p className="mt-0.5 text-xs text-sub">Linki açan herkes giriş yapmadan raporu görür (salt okunur). Sabitlenmemiş link her açılışta günceldir; şifre koyarsan önce şifre sorulur. Süresi dolunca ya da iptal edince çalışmaz.</p>
          <div className="mt-3 space-y-2">
            <input value={agency} onChange={(e) => setAgency(e.target.value)} placeholder="Hazırlayan (ajans adın, isteğe bağlı)" aria-label="Hazırlayan ajans adı" maxLength={80} className={`${INPUT} h-8`} />
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Şifre (isteğe bağlı, en az 6 karakter)" aria-label="Link şifresi" autoComplete="new-password" maxLength={100} className={`${INPUT} h-8`} />
            <label className="flex items-center gap-2 text-xs text-sub">
              <input type="checkbox" checked={whiteLabel} onChange={(e) => setWhiteLabel(e.target.checked)} />
              Epicsem adını gizle (beyaz etiket)
            </label>
            <label className="flex items-center gap-2 text-xs text-sub">
              <input type="checkbox" checked={frozen} onChange={(e) => setFrozen(e.target.checked)} />
              Bu anki hâliyle sabitle (yeni testler, sen &quot;Güncelle&quot;ye basana kadar görünmez)
            </label>
            <div className="flex flex-wrap items-center gap-3 text-xs text-sub">
              <label className="flex cursor-pointer items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element -- yerel önizleme */}
                {logo ? <img src={logo} alt="Seçilen logo" className="h-6 max-w-[80px] object-contain" /> : <span className="font-medium text-accent">Logo seç</span>}
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => pickLogo(e.target.files?.[0])} aria-label="Ajans logosu (PNG, JPG ya da WebP, en fazla 110 KB)" className="sr-only" />
              </label>
              {logo && <button type="button" onClick={() => setLogo("")} className="hover:underline">Logoyu kaldır</button>}
              <label className="flex items-center gap-1.5">
                <input type="color" value={color || "#4f00ff"} onChange={(e) => setColor(e.target.value)} aria-label="Marka rengi" className="h-6 w-8 cursor-pointer rounded border border-border bg-panel" />
                Marka rengi
              </label>
              {color && <button type="button" onClick={() => setColor("")} className="hover:underline">Varsayılan renk</button>}
            </div>
            {colorBad && <p className="text-xs text-danger-ink">Bu renk beyaz zeminde okunmuyor; daha koyu bir ton seç.</p>}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <select value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Geçerlilik süresi" className="h-8 rounded-[10px] border border-border bg-panel px-2 text-sm outline-none">
              <option value={7}>7 gün</option>
              <option value={30}>30 gün</option>
              <option value={90}>90 gün</option>
            </select>
            <button type="button" onClick={create} disabled={busy || colorBad} className={BTN1}>
              {busy ? "Oluşturuluyor…" : "Link oluştur ve kopyala"}
            </button>
          </div>
          {err && <p className="mt-2 text-xs text-danger-ink">{err}</p>}
          {links && links.length > 0 && (
            <ul className="mt-3 space-y-2 border-t border-border pt-3">
              {links.map((l) => (
                <li key={l.token} className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate text-sub">…/paylas/{l.token.slice(0, 8)}… · {day(l.expiresAt)}&apos;e kadar{l.locked ? " · 🔒" : ""}{l.whiteLabel ? " · etiketsiz" : ""}{l.frozenAt ? ` · ${day(l.frozenAt)} sürümü` : " · canlı"} · {l.views ? `${l.views} kez açıldı, son ${day(l.lastViewedAt!)}` : "henüz açılmadı"}</span>
                  <span className="flex shrink-0 gap-2">
                    {l.frozenAt && (
                      <button type="button" onClick={() => setFrozenFor(l.token, true)} disabled={refreshing === l.token} title="Paylaşılan sürümü şimdiki verilerle yenile" className="font-medium text-accent hover:underline disabled:opacity-60">
                        {refreshing === l.token ? "…" : "Güncelle"}
                      </button>
                    )}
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
