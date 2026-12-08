"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BTN1, INPUT } from "@/components/ui";

/** Tek kullanımlık bağlantıyla yeni şifre belirleme. */
export default function ResetPage() {
  const [token, setToken] = useState("");
  const [pw, setPw] = useState("");
  const [state, setState] = useState<{ busy?: boolean; error?: string; done?: boolean }>({});
  useEffect(() => setToken(new URLSearchParams(window.location.search).get("token") ?? ""), []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState({ busy: true });
    const r = await fetch("/api/auth/reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password: pw }) });
    const d = await r.json().catch(() => ({}));
    setState(r.ok ? { done: true } : { error: d.error ?? "Şifre değiştirilemedi" });
  }

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-sm flex-col justify-center gap-4 px-4 py-12">
      <h1 className="text-xl font-semibold text-ink">Yeni şifre belirle</h1>
      {state.done ? (
        <p className="text-sm text-sub">
          Şifren değişti. <Link href="/login" className="font-medium text-accent">Giriş yap →</Link>
        </p>
      ) : !token ? (
        <p className="text-sm text-sub">Bağlantı eksik. Sana gönderilen bağlantının tamamını aç.</p>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <label className="block text-sm">
            <span className="mb-1 block text-sub">Yeni şifre (en az 8 karakter)</span>
            <input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} minLength={8} required className={INPUT} />
          </label>
          {state.error && <p role="alert" className="text-sm text-danger-ink">{state.error}</p>}
          <button disabled={state.busy || pw.length < 8} className={`${BTN1} w-full`}>
            {state.busy ? "Kaydediliyor…" : "Şifreyi kaydet"}
          </button>
        </form>
      )}
    </div>
  );
}
