"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchUsage } from "@/lib/usage-client";

interface Usage {
  plan: string;
  planLabel?: string;
  demoMode: boolean;
  trialEndsAt?: string | null;
  engineQueries: { used: number; limit: number };
  engineErrors?: { engine: string; message: string; at: string }[];
  freshOpens?: number;
  freshApprovals?: number;
  freshAutoDrafts?: number;
  mapDrops?: number;
  rankDrops?: number;
}

const ENGINE_NAME: Record<string, string> = { openai: "ChatGPT", anthropic: "Claude", google: "Gemini", perplexity: "Perplexity", dataforseo: "Google AI Özeti", google_aio: "Google AI Özeti", serpapi: "Google AI Özeti (SerpApi)", cloro: "Google AI Özeti (cloro)" };

/** Thin bar above every app page: current plan + this month's engine usage + upgrade. */
export default function AppTopBar() {
  const [u, setU] = useState<Usage | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const load = () =>
      fetchUsage()
        .then(setU)
        .finally(() => setLoaded(true));
    load();
    window.addEventListener("epicsem:usage-changed", load);
    return () => window.removeEventListener("epicsem:usage-changed", load);
  }, []);

  // Oturum yok (ör. ana sayfa sidebar'lı açıldığında): gezinme + giriş/kayıt.
  if (!u && loaded)
    return (
      <div className="flex items-center justify-end gap-4 border-b border-border bg-panel px-4 py-2 text-sm md:h-14 md:gap-6 md:px-6 md:py-0">
        <Link href="/#nasil-calisir" className="hidden text-ink/60 hover:text-ink md:inline">Nasıl çalışır</Link>
        <Link href="/#tum-araclar" className="hidden text-ink/60 hover:text-ink md:inline">Araçlar</Link>
        <Link href="/login" className="font-medium text-ink/80 hover:text-ink">Giriş yap</Link>
        <Link href="/login?mode=signup" className="rounded-lg bg-accent text-white px-3.5 py-1.5 text-xs font-medium hover:opacity-90">
          Ücretsiz başla
        </Link>
      </div>
    );

  if (!u) return <div className="hidden md:block h-14 border-b border-border bg-panel" />;

  const { used, limit } = u.engineQueries;
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const barTone = pct >= 90 ? "bg-danger" : pct >= 70 ? "bg-warn" : "bg-accent";

  return (
    // Mobilde de görünür: deneme süresi, kayıt çağrısı ve kota telefonda kaybolmasın.
    <div className="flex flex-wrap items-center justify-end gap-2 border-b border-border bg-panel px-4 py-2 md:h-14 md:flex-nowrap md:gap-4 md:px-6 md:py-0">
      {u.demoMode && <span className="badge badge-warning">Demo modu</span>}
      {u.plan === "guest" && (
        <Link href="/login?mode=signup" title="Şu an her şey yalnızca bu tarayıcıda. Kayıt olursan projen ve testlerin hesabına geçer." className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:opacity-90">
          Kayıt ol<span className="hidden sm:inline">, verilerin kaybolmasın</span>
        </Link>
      )}
      {u.plan === "owner" && <Link href="/admin" className="hidden text-xs font-medium text-ink/60 hover:text-ink md:inline">Müşteri hesapları</Link>}
      {!!u.freshOpens && (
        <Link href="/satis-taramasi#raporu-acanlar" className="rounded-md bg-seo/10 px-2 py-1 text-xs font-medium text-seo-ink">
          {u.freshOpens} rapor açıldı
        </Link>
      )}
      {!!u.freshApprovals && (
        <Link href="/editor" className="rounded-md bg-seo/10 px-2 py-1 text-xs font-medium text-seo-ink">
          {u.freshApprovals} yazıya müşteri yanıtı
        </Link>
      )}
      {!!u.freshAutoDrafts && (
        <Link href="/editor" className="rounded-md bg-seo/10 px-2 py-1 text-xs font-medium text-seo-ink">
          {u.freshAutoDrafts} yazı sitende taslak olarak hazır
        </Link>
      )}
      {!!u.rankDrops && (
        <Link href="/rankings" className="rounded-md bg-danger/10 px-2 py-1 text-xs font-medium text-danger-ink">
          {u.rankDrops} kelimede Google sıran düştü
        </Link>
      )}
      {!!u.mapDrops && (
        <Link href="/harita-sira" className="rounded-md bg-danger/10 px-2 py-1 text-xs font-medium text-danger-ink">
          {u.mapDrops} harita taramasında sıran düştü
        </Link>
      )}
      {u.engineErrors?.map((e) => (
        <span key={e.engine} role="alert" title={`${e.message} (${new Date(e.at).toLocaleString("tr-TR")})`} className="rounded-md bg-danger/10 px-2 py-1 text-xs font-medium text-danger-ink">
          {ENGINE_NAME[e.engine] ?? e.engine} ölçülmüyor: {/kredi|bakiye|verify/i.test(e.message) ? "kredi/bakiye yok" : /anahtar/i.test(e.message) ? "anahtar geçersiz" : "hata"}
        </span>
      ))}
      {u.trialEndsAt && (() => {
        const days = Math.ceil((new Date(u.trialEndsAt).getTime() - Date.now()) / 864e5);
        return (
          <Link href="/billing" title={days > 0 ? undefined : "Haftalık AI testleri, sıra ve harita takibi, site denetimi ve takvim gönderimleri duraklatıldı. Paket alınca ayarların korunmuş olarak kaldığı yerden devam eder."} className={`rounded-md px-2 py-1 text-xs font-medium ${days > 0 ? "bg-accent/10 text-accent" : "bg-danger/10 text-danger-ink"}`}>
            {days > 0 ? <>Deneme<span className="hidden sm:inline">:</span> {days} gün<span className="hidden sm:inline"> kaldı</span></> : <>Deneme bitti<span className="hidden sm:inline"> · otomatik takipler duraklatıldı, paket seç</span></>}
          </Link>
        );
      })()}
      <Link href="/billing" className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-muted md:gap-3" title="Bu ayki AI motor sorgusu kullanımı (her ayın başında sıfırlanır) — ayrıntılar">
        <div className="text-right leading-tight">
          <div className="hidden text-xs text-ink/60 md:block">AI motor sorgusu</div>
          <div className="text-xs font-medium text-ink/80">
            {used.toLocaleString("tr-TR")} / {limit >= 1e9 ? "sınırsız" : limit.toLocaleString("tr-TR")}<span className="md:hidden"> sorgu</span>
          </div>
        </div>
        <div className="hidden sm:block w-14 md:w-24 h-1.5 rounded-full bg-muted overflow-hidden">
          <div className={`h-full ${barTone}`} style={{ width: `${pct}%` }} />
        </div>
      </Link>
    </div>
  );
}
