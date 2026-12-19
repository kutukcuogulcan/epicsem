"use client";

import Link from "next/link";
import { useState } from "react";
import type { FreeRobotsResult } from "@/app/api/free-robots/route";
import { CARD } from "@/components/ui";

const BTN1 = "inline-flex h-11 items-center justify-center gap-1.5 rounded-[12px] bg-accent px-5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60";
const ROLE = { citation: "AI cevaplarında kaynak", fetch: "Canlı sayfa okuma", training: "Model eğitimi" } as const;
const ROLE_ORDER = ["citation", "fetch", "training"] as const;

const FAQ: [string, string][] = [
  ["Eğitim botlarını engellemek kötü mü?", "Hayır, bilinçli bir tercih olabilir. GPTBot, ClaudeBot, Google-Extended gibi eğitim botlarını engellemek içeriğinin model eğitiminde kullanılmasını durdurur; ChatGPT ya da Claude cevaplarında kaynak gösterilmeni engellemez. Kaynak ve canlı okuma botlarını ise açık tutmalısın."],
  ["robots.txt yoksa ne olur?", "Tüm botlar siteye girebilir. Hata değildir; ama hangi botun gireceğine sen karar vermek istiyorsan bir robots.txt eklemelisin."],
  ["Düzeltmeyi nasıl uygularım?", "Önerilen satırları sitenin kök dizinindeki robots.txt dosyasının sonuna ekle. Bot adıyla yazılan blok, genel (User-agent: *) kuralının önüne geçer."],
  ["Ücretli mi?", "Hayır. Kayıt gerekmez, saatte 10 kontrol yapılabilir."],
];

export default function RobotsChecker() {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [r, setR] = useState<FreeRobotsResult | null>(null);
  const [copied, setCopied] = useState(false);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setR(null);
    setCopied(false);
    try {
      const res = await fetch("/api/free-robots", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Kontrol yapılamadı");
      setR(d.result);
    } catch (x) {
      setErr(x instanceof Error ? x.message : "Kontrol yapılamadı");
    } finally {
      setBusy(false);
    }
  }

  const verdict = !r ? "" : r.blockedAnswer.length ? `${r.blockedAnswer.length} AI botu engelli: AI cevaplarında kaynak gösterilmen zorlaşıyor` : r.blockedTraining.length ? "AI cevap botları açık; yalnız eğitim botları engelli" : "Tüm AI botları sitene girebiliyor";
  const tone = !r ? "" : r.blockedAnswer.length ? "text-danger-ink" : "text-seo-ink";

  return (
    <div className="mx-auto max-w-4xl px-5 pb-20 pt-14">
      <div className="text-center">
        <span className="inline-flex rounded-full bg-accent/10 px-3 py-1 text-xs font-medium text-accent">Ücretsiz · kayıt gerekmez · 27 AI botu</span>
        <h1 className="mx-auto mt-4 max-w-2xl text-[34px] font-semibold leading-tight tracking-tight text-ink md:text-[44px]">ChatGPT ve Claude sitene girebiliyor mu?</h1>
        <p className="mx-auto mt-3 max-w-xl text-[15px] text-sub">Site adresini yaz; robots.txt dosyanın ChatGPT, Claude, Perplexity, Gemini, Google ve diğer AI botlarını engelleyip engellemediğine bakalım.</p>
      </div>

      <form onSubmit={run} className={`${CARD} mx-auto mt-8 flex max-w-2xl items-center gap-2 p-2 pl-4`}>
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="siteniz.com" aria-label="Site adresi" className="min-w-0 flex-1 bg-transparent py-2 text-[15px] outline-none" />
        <button type="submit" disabled={busy || url.trim().length < 4} className={BTN1}>
          {busy ? "Kontrol ediliyor…" : "Kontrol et"}
        </button>
      </form>
      {err && <p role="alert" className="mx-auto mt-3 max-w-2xl text-center text-sm text-danger-ink">{err}</p>}

      {r && (
        <div className="mt-10 space-y-4" aria-live="polite">
          <div className={`${CARD} p-6`}>
            <div className="text-xs font-medium uppercase tracking-wide text-sub">{r.host}{r.path !== "/" ? ` · ${r.path}` : ""}</div>
            <h2 className={`mt-1 text-xl font-semibold ${tone}`}>{verdict}</h2>
            <p className="mt-1 text-[13px] text-sub">
              robots.txt: {r.found ? <a href={r.robotsUrl} target="_blank" rel="noopener noreferrer nofollow" className="text-accent hover:underline">bulundu</a> : "yok (tüm botlar izinli)"}
              {" · "}site haritası satırı: {r.sitemaps.length ? `${r.sitemaps.length} adet` : "yok"}
              {" · "}llms.txt: {r.llmsTxt ? "var" : "yok"}
            </p>
          </div>

          {r.fix && (
            <div className={`${CARD} p-5`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">Düzeltme: robots.txt dosyanın sonuna ekle</h3>
                <button type="button" onClick={() => navigator.clipboard.writeText(r.fix).then(() => setCopied(true)).catch(() => {})} className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:border-accent/40">
                  {copied ? "Kopyalandı ✓" : "Kopyala"}
                </button>
              </div>
              <pre className="mt-3 max-h-64 overflow-auto rounded-xl bg-muted p-3 text-[12px] leading-5">{r.fix}</pre>
            </div>
          )}

          {ROLE_ORDER.map((role) => (
            <div key={role} className={`${CARD} overflow-hidden`}>
              <h3 className="px-5 pt-4 text-sm font-semibold">{ROLE[role]}</h3>
              <ul className="mt-2 grid sm:grid-cols-2">
                {r.bots.filter((b) => b.role === role).map((b) => (
                  <li key={b.userAgent} className="flex items-center gap-3 border-t border-border px-5 py-2.5 text-[13px]">
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${b.allowed ? "bg-seo" : role === "training" ? "bg-warn" : "bg-danger"}`} aria-label={b.allowed ? "İzinli" : "Engelli"}>{b.allowed ? "✓" : "✕"}</span>
                    <span className="min-w-0 flex-1 truncate font-medium">{b.userAgent}</span>
                    <span className="shrink-0 text-xs text-sub">{b.engine}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="flex flex-col items-center gap-4 rounded-2xl border border-[#BDB4FF] bg-accent/[0.04] p-6 text-center md:flex-row md:text-left">
            <div className="flex-1">
              <h3 className="text-base font-semibold">Botlar girebiliyor; peki AI seni öneriyor mu?</h3>
              <p className="mt-1 text-[13px] text-sub">Ücretsiz hesapla ChatGPT, Claude ve Gemini&apos;ye müşterilerinin sorularını her hafta soralım: anılıyor musun, rakibin mi öneriliyor, hangi siteler kaynak. 7 gün ücretsiz, kart gerekmez.</p>
            </div>
            <Link href={`/login?next=${encodeURIComponent(`/onboarding?url=${r.host}`)}`} className={BTN1}>Ücretsiz başla →</Link>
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
