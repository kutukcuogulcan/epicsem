"use client";

import Link from "next/link";
import { useState } from "react";
import type { MetaCheck } from "@/lib/meta-check";
import { CARD } from "@/components/ui";

const BTN1 = "inline-flex h-11 items-center justify-center gap-1.5 rounded-[12px] bg-accent px-5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60";
const ICON = { ok: ["✓", "bg-seo"], warn: ["!", "bg-warn"], bad: ["✕", "bg-danger"] } as const;
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

const FAQ: [string, string][] = [
  ["Bu araç neyi kontrol ediyor?", "Yazdığın tek sayfada: title, meta açıklama, robots (noindex), canonical, H1, Open Graph, X (Twitter) kartı, mobil viewport, sayfa dili ve JSON-LD yapısal veri. Her eksik için ne yapacağını yazar."],
  ["Google önizlemesi birebir aynı mı?", "Yaklaşıktır. Google başlığı ve açıklamayı bazen kendisi yeniden yazar; uzunluk sınırları da piksele göre değişir."],
  ["Ücretli mi?", "Hayır. Kayıt gerekmez, yapay zekâ kullanmaz; saatte 10 kontrol yapılabilir. Tüm siteyi taramak için ücretsiz hesap aç."],
];

export default function MetaChecker() {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [r, setR] = useState<MetaCheck | null>(null);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setR(null);
    try {
      const res = await fetch("/api/free-meta", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Kontrol yapılamadı");
      setR(d.result);
    } catch (x) {
      setErr(x instanceof Error ? x.message : "Kontrol yapılamadı");
    } finally {
      setBusy(false);
    }
  }

  const host = r ? new URL(r.url).hostname.replace(/^www\./, "") : "";
  const fixes = r?.items.filter((i) => i.status !== "ok" && i.fix) ?? [];

  return (
    <div className="mx-auto max-w-4xl px-5 pb-20 pt-14">
      <div className="text-center">
        <span className="inline-flex rounded-full bg-accent/10 px-3 py-1 text-xs font-medium text-accent">Ücretsiz · kayıt gerekmez · 10 saniye</span>
        <h1 className="mx-auto mt-4 max-w-2xl text-[34px] font-semibold leading-tight tracking-tight text-ink md:text-[44px]">Meta etiketlerin doğru mu?</h1>
        <p className="mx-auto mt-3 max-w-xl text-[15px] text-sub">Sayfa adresini yaz; title, meta açıklama, canonical, H1, sosyal paylaşım ve yapısal veri etiketlerini kontrol edelim, Google&apos;da nasıl görüneceğini gösterelim.</p>
      </div>

      <form onSubmit={run} className={`${CARD} mx-auto mt-8 flex max-w-2xl items-center gap-2 p-2 pl-4`}>
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="siteniz.com/sayfa" aria-label="Sayfa adresi" className="min-w-0 flex-1 bg-transparent py-2 text-[15px] outline-none" />
        <button type="submit" disabled={busy || url.trim().length < 4} className={BTN1}>
          {busy ? "Kontrol ediliyor…" : "Kontrol et"}
        </button>
      </form>
      {err && <p role="alert" className="mx-auto mt-3 max-w-2xl text-center text-sm text-danger-ink">{err}</p>}

      {r && (
        <div className="mt-10 space-y-4" aria-live="polite">
          <div className={`${CARD} grid gap-6 p-6 md:grid-cols-[140px_1fr]`}>
            <div className="text-center">
              <div className={`text-[52px] font-semibold leading-none tabular-nums ${r.score >= 80 ? "text-seo-ink" : r.score >= 50 ? "text-warn-ink" : "text-danger-ink"}`}>{r.score}</div>
              <div className="mt-1 text-xs text-sub">/100 meta puanı</div>
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium uppercase tracking-wide text-sub">Google önizlemesi (yaklaşık)</div>
              <div className="mt-2 rounded-xl border border-border bg-white p-4 text-left" style={{ fontFamily: "arial, sans-serif" }}>
                <div className="truncate text-[12px] text-[#202124]">{host} › {cut(new URL(r.url).pathname, 40)}</div>
                <div className="mt-0.5 text-[18px] leading-snug text-[#1a0dab]">{r.title ? cut(r.title, 60) : <span className="text-danger-ink">Başlık yok</span>}</div>
                <div className="mt-0.5 text-[13px] leading-5 text-[#4d5156]">{r.description ? cut(r.description, 160) : <span className="text-danger-ink">Meta açıklama yok; Google sayfadan rastgele bir metin seçer.</span>}</div>
              </div>
            </div>
          </div>

          <div className={`${CARD} overflow-hidden`}>
            {r.items.map((i) => (
              <div key={i.key} className="flex items-start gap-3 border-t border-border px-5 py-3 first:border-t-0">
                <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${ICON[i.status][1]}`} aria-label={i.status === "ok" ? "Tamam" : i.status === "warn" ? "Uyarı" : "Sorun"}>{ICON[i.status][0]}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-[14px] font-medium">{i.label}</div>
                  <div className="break-words text-[12px] text-sub">{i.detail}</div>
                </div>
              </div>
            ))}
          </div>

          {fixes.length > 0 && (
            <div className={`${CARD} p-5`}>
              <h2 className="text-sm font-semibold">Düzeltmeler</h2>
              <ol className="mt-3 space-y-2.5">
                {fixes.map((f, n) => (
                  <li key={f.key} className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/10 text-xs font-semibold text-accent">{n + 1}</span>
                    <div>
                      <div className="text-[14px] font-medium">{f.label}</div>
                      <div className="text-[12px] text-sub">{f.fix}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}

          <div className="flex flex-col items-center gap-4 rounded-2xl border border-[#BDB4FF] bg-accent/[0.04] p-6 text-center md:flex-row md:text-left">
            <div className="flex-1">
              <h3 className="text-base font-semibold">Eksik etiketleri AI ile yazdır, tüm siteyi tara</h3>
              <p className="mt-1 text-[13px] text-sub">Ücretsiz hesapla: sayfaya uygun title, meta açıklama, şema ve alt metin üretici, tüm sitenin denetimi, Google sıra takibi ve AI görünürlüğü. 7 gün ücretsiz, kart gerekmez.</p>
            </div>
            <Link href={`/login?next=${encodeURIComponent(`/onboarding?url=${host}`)}`} className={BTN1}>Ücretsiz başla →</Link>
          </div>
        </div>
      )}

      <div className="mx-auto mt-14 max-w-2xl">
        <h2 className="text-lg font-semibold">Sık sorulanlar</h2>
        <div className="mt-3 divide-y divide-border">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-3">
              <summary className="flex cursor-pointer list-none items-center justify-between text-[14px] font-medium">
                {q}
                <span className="text-sub transition group-open:rotate-180">▾</span>
              </summary>
              <p className="mt-2 text-[13px] leading-6 text-sub">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
}
