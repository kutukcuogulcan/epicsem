"use client";

import Link from "next/link";
import { useState } from "react";
import type { FreeRankResult } from "@/app/api/free-rank/route";
import { CARD } from "@/components/ui";

const BTN1 = "inline-flex h-11 items-center justify-center gap-1.5 rounded-[12px] bg-accent px-5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60";
const INPUT = "min-w-0 flex-1 rounded-[10px] bg-transparent px-3 py-2 text-[15px] outline-none";

const FAQ: [string, string][] = [
  ["Sonuç hangi Google'dan?", "Google Türkiye, masaüstü, Türkçe sonuçlar. Kişiselleştirme ve konum etkisi olmadan ölçülür; kendi tarayıcında gördüğün sıra biraz farklı olabilir."],
  ["Neden ilk 20 ile sınırlı?", "Ücretsiz sorguda ilk iki sayfaya bakıyoruz. Aynı kelime aynı hafta içinde tekrar sorulursa sonuç önbellekten gelir. Hesabınla takip ettiğin kelimeler her gün yeniden ölçülür."],
  ["Ücretli mi?", "Hayır. Kayıt gerekmez, saatte 5 sorgu yapılabilir."],
];

export default function RankFinder() {
  const [domain, setDomain] = useState("");
  const [keyword, setKeyword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [r, setR] = useState<FreeRankResult | null>(null);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setR(null);
    try {
      const res = await fetch("/api/free-rank", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domain, keyword }) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Sorgu yapılamadı");
      setR(d.result);
    } catch (x) {
      setErr(x instanceof Error ? x.message : "Sorgu yapılamadı");
    } finally {
      setBusy(false);
    }
  }

  const signup = r ? `/login?next=${encodeURIComponent(`/onboarding?url=${r.domain}`)}` : "/login?next=/onboarding";
  const ready = domain.trim().length >= 4 && keyword.trim().length >= 2;

  return (
    <div className="mx-auto max-w-4xl px-5 pb-20 pt-14">
      <div className="text-center">
        <span className="inline-flex rounded-full bg-accent/10 px-3 py-1 text-xs font-medium text-accent">Ücretsiz · kayıt gerekmez · Google Türkiye</span>
        <h1 className="mx-auto mt-4 max-w-2xl text-[34px] font-semibold leading-tight tracking-tight text-ink md:text-[44px]">Siten Google&apos;da kaçıncı sırada?</h1>
        <p className="mx-auto mt-3 max-w-xl text-[15px] text-sub">Site adresini ve anahtar kelimeyi yaz; sıranı, ilk 10&apos;daki rakipleri ve o aramada Google AI özeti çıkıp çıkmadığını görelim.</p>
      </div>

      <form onSubmit={run} className={`${CARD} mx-auto mt-8 flex max-w-2xl flex-col gap-2 p-2 sm:flex-row sm:items-center`}>
        <input value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="siteniz.com" aria-label="Site adresi" className={INPUT} />
        <span className="hidden h-6 w-px bg-border sm:block" aria-hidden />
        <input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="anahtar kelime" aria-label="Anahtar kelime" className={INPUT} />
        <button type="submit" disabled={busy || !ready} className={BTN1}>
          {busy ? "Aranıyor…" : "Sıramı bul"}
        </button>
      </form>
      {err && <p role="alert" className="mx-auto mt-3 max-w-2xl text-center text-sm text-danger-ink">{err}</p>}
      {busy && (
        <div className="mx-auto mt-6 flex max-w-2xl items-center justify-center gap-3 text-sm text-sub">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-accent border-t-transparent" />
          Google Türkiye sonuçları alınıyor (10-30 saniye)…
        </div>
      )}

      {r && (
        <div className="mt-10 space-y-4" aria-live="polite">
          <div className={`${CARD} grid items-center gap-6 p-6 md:grid-cols-[160px_1fr]`}>
            <div className="text-center">
              <div className={`text-[56px] font-semibold leading-none tabular-nums ${!r.hit ? "text-danger-ink" : r.hit.rank <= 3 ? "text-seo-ink" : r.hit.rank <= 10 ? "text-accent" : "text-warn-ink"}`}>{r.hit ? r.hit.rank : "20+"}</div>
              <div className="mt-1 text-xs text-sub">Google sırası</div>
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium uppercase tracking-wide text-sub">{r.domain} · “{r.keyword}”</div>
              <h2 className="mt-1 text-xl font-semibold">
                {!r.hit ? "İlk 20 sonuçta yoksun" : r.hit.rank <= 3 ? "İlk 3'tesin" : r.hit.rank <= 10 ? "İlk sayfadasın" : "İkinci sayfadasın — ilk sayfaya çok yakın"}
              </h2>
              {r.hit && <p className="mt-1 truncate text-[13px] text-sub">Sıralanan sayfa: <a href={r.hit.url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">{r.hit.url}</a></p>}
              <p className="mt-1 text-[13px] text-sub">Bu aramada Google AI özeti {r.aiOverview ? "çıkıyor" : "çıkmıyor"}.</p>
            </div>
          </div>

          {r.top.length > 0 && (
            <div className={`${CARD} overflow-hidden`}>
              <h3 className="px-5 pt-4 text-sm font-semibold">İlk 10 sonuç</h3>
              <ol className="mt-2">
                {r.top.map((t) => {
                  const own = r.hit?.url === t.url;
                  return (
                    <li key={`${t.rank}-${t.url}`} className={`flex items-center gap-3 border-t border-border px-5 py-2.5 text-[13px] ${own ? "bg-accent/[0.06] font-medium" : ""}`}>
                      <span className="w-6 shrink-0 text-right tabular-nums text-sub">{t.rank}</span>
                      <span className="w-40 shrink-0 truncate">{t.domain}</span>
                      <span className="min-w-0 flex-1 truncate text-sub">{t.url}</span>
                      {own && <span className="shrink-0 rounded bg-accent/10 px-1.5 py-px text-[10px] font-medium text-accent">SEN</span>}
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          <div className="flex flex-col items-center gap-4 rounded-2xl border border-[#BDB4FF] bg-accent/[0.04] p-6 text-center md:flex-row md:text-left">
            <div className="flex-1">
              <h3 className="text-base font-semibold">Bu kelimeyi her gün otomatik takip et</h3>
              <p className="mt-1 text-[13px] text-sub">Ücretsiz hesapla: sıra düşünce uyarı, neden düştüğü, rakip kıyaslama, harita sırası ve ChatGPT, Gemini, Claude&apos;da markanın görünürlüğü. 7 gün ücretsiz, kart gerekmez.</p>
            </div>
            <Link href={signup} className={BTN1}>Ücretsiz başla →</Link>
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
