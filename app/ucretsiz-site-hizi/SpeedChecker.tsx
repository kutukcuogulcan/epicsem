"use client";

import Link from "next/link";
import { useState } from "react";
import ToolFaq from "@/components/ToolFaq";
import type { CwvCategory, PageSpeedResult } from "@/lib/pagespeed";
import { CARD } from "@/components/ui";

const BTN1 = "inline-flex h-11 items-center justify-center gap-1.5 rounded-[12px] bg-accent px-5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60";
const CAT: Record<string, [string, string]> = { FAST: ["İyi", "bg-seo"], AVERAGE: ["Geliştirilmeli", "bg-warn"], SLOW: ["Yavaş", "bg-danger"] };
const sec = (ms: number | null) => (ms === null ? "—" : ms >= 1000 ? `${(ms / 1000).toFixed(1).replace(".", ",")} sn` : `${ms} ms`);
const val = (key: string, v: number | null) => (v === null ? "—" : key === "CLS" ? v.toFixed(2).replace(".", ",") : sec(v));
const scoreTone = (s: number) => (s >= 90 ? "text-seo-ink" : s >= 50 ? "text-warn" : "text-danger-ink");

const FAQ: [string, string][] = [
  ["Veriler nereden geliyor?", "Google PageSpeed Insights'tan. Gerçek kullanıcı verisi, Chrome kullanıcılarının son 28 günde siteni açarken yaşadığı hızdır (Chrome UX Report). Puan ise Google'ın sayfayı o an bir test cihazında yüklemesiyle ölçülür."],
  ["Gerçek kullanıcı verisi neden çıkmıyor?", "Google bu veriyi yalnız yeterince ziyaret alan sayfa ve siteler için yayınlar. Trafiği az olan sitelerde yalnız test puanı görünür."],
  ["Puanım her ölçümde neden değişiyor?", "Test puanı sunucunun o anki yanıt süresine ve ağ koşullarına göre birkaç puan oynar. Kalıcı karar için gerçek kullanıcı verisine bak."],
  ["Ücretli mi?", "Hayır. Kayıt gerekmez, saatte 5 ölçüm yapılabilir. Ölçüm 30-60 saniye sürebilir."],
];

function Badge({ c }: { c: CwvCategory }) {
  if (!c) return <span className="text-xs text-sub">veri yok</span>;
  const [label, bg] = CAT[c];
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold text-white ${bg}`}>{label}</span>;
}

export default function SpeedChecker({ ready }: { ready: boolean }) {
  const [url, setUrl] = useState("");
  const [strategy, setStrategy] = useState<"mobile" | "desktop">("mobile");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [r, setR] = useState<PageSpeedResult | null>(null);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setR(null);
    try {
      const res = await fetch("/api/free-speed", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url, strategy }) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Ölçüm yapılamadı");
      setR(d.result);
    } catch (x) {
      setErr(x instanceof Error ? x.message : "Ölçüm yapılamadı");
    } finally {
      setBusy(false);
    }
  }

  const host = r ? new URL(r.url).hostname.replace(/^www\./, "") : "";
  const verdict = !r ? "" : r.passed === true ? "Core Web Vitals testini geçiyor" : r.passed === false ? "Core Web Vitals testini geçemiyor" : "Gerçek kullanıcı verisi yok; test puanına bak";

  return (
    <div className="mx-auto max-w-4xl px-5 pb-20 pt-14">
      <div className="text-center">
        <span className="inline-flex rounded-full bg-accent/10 px-3 py-1 text-xs font-medium text-accent">Ücretsiz · kayıt gerekmez · Google verisi</span>
        <h1 className="mx-auto mt-4 max-w-2xl text-[34px] font-semibold leading-tight tracking-tight text-ink md:text-[44px]">Siten ne kadar hızlı açılıyor?</h1>
        <p className="mx-auto mt-3 max-w-xl text-[15px] text-sub">Sayfa adresini yaz; Google&apos;ın Core Web Vitals ölçümlerini, hız puanını ve sayfayı en çok yavaşlatan nedenleri gösterelim.</p>
      </div>

      {!ready && <p role="status" className="mx-auto mt-8 max-w-2xl rounded-2xl border border-border bg-panel px-5 py-4 text-center text-sm text-sub">Site hızı ölçümü şu an geçici olarak kapalı. Bu arada <a href="/ucretsiz-meta-kontrol" className="font-medium text-accent hover:underline">meta etiket kontrolünü</a> ya da <a href="/ai-gorunurluk-testi" className="font-medium text-accent hover:underline">AI görünürlük testini</a> deneyebilirsin.</p>}
      {ready && <form onSubmit={run} className={`${CARD} mx-auto mt-8 flex max-w-2xl flex-col gap-2 p-2 sm:flex-row sm:items-center sm:pl-4`}>
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="siteniz.com" aria-label="Sayfa adresi" className="min-w-0 flex-1 bg-transparent px-2 py-2 text-[15px] outline-none sm:px-0" />
        <div className="flex gap-2">
          <div role="radiogroup" aria-label="Cihaz" className="flex rounded-[12px] border border-border p-0.5 text-[13px]">
            {(["mobile", "desktop"] as const).map((s) => (
              <button key={s} type="button" role="radio" aria-checked={strategy === s} onClick={() => setStrategy(s)} className={`rounded-[10px] px-3 py-2 font-medium ${strategy === s ? "bg-accent/10 text-accent" : "text-sub"}`}>
                {s === "mobile" ? "Mobil" : "Masaüstü"}
              </button>
            ))}
          </div>
          <button type="submit" disabled={busy || url.trim().length < 4} className={`${BTN1} flex-1 sm:flex-none`}>
            {busy ? "Ölçülüyor…" : "Ölç"}
          </button>
        </div>
      </form>}
      {busy && <p className="mx-auto mt-3 max-w-2xl text-center text-[13px] text-sub">Google sayfayı yüklüyor; 30-60 saniye sürebilir.</p>}
      {err && <p role="alert" className="mx-auto mt-3 max-w-2xl text-center text-sm text-danger-ink">{err}</p>}

      {r && (
        <div className="mt-10 space-y-4" aria-live="polite">
          <div className={`${CARD} flex flex-col gap-5 p-6 sm:flex-row sm:items-center`}>
            {r.labScore !== null && (
              <div className="text-center sm:w-32">
                <div className={`text-5xl font-semibold tabular-nums ${scoreTone(r.labScore)}`}>{r.labScore}</div>
                <div className="mt-1 text-xs text-sub">hız puanı / 100</div>
              </div>
            )}
            <div className="flex-1">
              <div className="text-xs font-medium uppercase tracking-wide text-sub">{host} · {r.strategy === "mobile" ? "mobil" : "masaüstü"}</div>
              <h2 className={`mt-1 text-xl font-semibold ${r.passed === false ? "text-danger-ink" : r.passed ? "text-seo-ink" : "text-ink"}`}>{verdict}</h2>
              <p className="mt-1 text-[13px] text-sub">
                {r.fieldScope === "url" ? "Gerçek kullanıcı verisi bu sayfanın son 28 gününden." : r.fieldScope === "origin" ? "Bu sayfa için yeterli veri yok; gerçek kullanıcı verisi tüm sitenin son 28 gününden." : "Google bu site için gerçek kullanıcı verisi yayınlamıyor (trafik az olabilir)."}
              </p>
            </div>
          </div>

          {r.fieldScope !== "none" && (
            <div className={`${CARD} overflow-hidden`}>
              <h3 className="px-5 pt-4 text-sm font-semibold">Gerçek kullanıcı deneyimi (75. yüzdelik)</h3>
              <ul className="mt-2">
                {r.metrics.map((m) => (
                  <li key={m.key} className="flex items-center gap-3 border-t border-border px-5 py-2.5 text-[13px]">
                    <span className="min-w-0 flex-1">{m.label}</span>
                    <span className="hidden text-xs text-sub sm:inline">hedef {m.good}</span>
                    <span className="w-16 text-right font-medium tabular-nums">{val(m.key, m.p75)}</span>
                    <span className="w-24 text-right"><Badge c={m.category} /></span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className={`${CARD} overflow-hidden`}>
            <h3 className="px-5 pt-4 text-sm font-semibold">Test ölçümü</h3>
            <ul className="mt-2 grid sm:grid-cols-2">
              {([["İlk görüntü (FCP)", sec(r.lab.fcpMs)], ["Ana içerik (LCP)", sec(r.lab.lcpMs)], ["Engellenme süresi (TBT)", sec(r.lab.tbtMs)], ["Sayfa kayması (CLS)", r.lab.cls === null ? "—" : r.lab.cls.toFixed(2).replace(".", ",")], ["Hız endeksi", sec(r.lab.si)]] as const).map(([k, v]) => (
                <li key={k} className="flex justify-between border-t border-border px-5 py-2.5 text-[13px]">
                  <span>{k}</span>
                  <span className="font-medium tabular-nums">{v}</span>
                </li>
              ))}
            </ul>
          </div>

          {r.opportunities.length > 0 && (
            <div className={`${CARD} p-5`}>
              <h3 className="text-sm font-semibold">Sayfayı en çok yavaşlatanlar</h3>
              <ul className="mt-3 space-y-2">
                {r.opportunities.map((o) => (
                  <li key={o.title} className="flex items-start justify-between gap-3 text-[13px]">
                    <span>{o.title}</span>
                    <span className="shrink-0 text-xs text-sub">~{sec(o.savingsMs)} kazanç</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-col items-center gap-4 rounded-2xl border border-[#BDB4FF] bg-accent/[0.04] p-6 text-center md:flex-row md:text-left">
            <div className="flex-1">
              <h3 className="text-base font-semibold">Hız tek sayfada değil, tüm sitede önemli</h3>
              <p className="mt-1 text-[13px] text-sub">Ücretsiz hesapla tüm siteni denetleyelim; Google sıralarını ve AI cevaplarında anılıp anılmadığını her hafta takip edelim. 7 gün ücretsiz, kart gerekmez.</p>
            </div>
            <Link href={`/login?next=${encodeURIComponent(`/onboarding?url=${host}&go=1`)}`} className={BTN1}>Ücretsiz başla →</Link>
          </div>
        </div>
      )}

      <ToolFaq items={FAQ} />
    </div>
  );
}
