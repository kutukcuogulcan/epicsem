"use client";

import { useEffect, useState } from "react";
import { BTN1, Card, INPUT, PageHeader } from "@/components/ui";
import SerpReport, { type SerpAnalysis } from "@/components/tool/SerpReport";

type State = { keyword: string; data: SerpAnalysis | null; error: string | null; loading: boolean };

/** SERP Analizi: bir kelimede Google ilk sayfası ne yazıyor, ne kadar uzun, hangi alt konuları işliyor. */
export default function SerpPage() {
  const [q, setQ] = useState("");
  const [s, setS] = useState<State | null>(null);
  const [serpAvailable, setSerpAvailable] = useState(true);

  useEffect(() => {
    fetch("/api/keywords/research")
      .then((r) => (r.ok ? r.json() : { serpAvailable: false }))
      .then((d: { serpAvailable?: boolean }) => setSerpAvailable(!!d.serpAvailable))
      .catch(() => {});
  }, []);

  async function run(keyword: string) {
    keyword = keyword.trim();
    if (keyword.length < 2) return;
    setQ(keyword);
    setS({ keyword, data: null, error: null, loading: true });
    try {
      // shortcut: yalnızca Google Türkiye (tr/tr); başka pazar istenirse Anahtar Kelime sayfasındaki pazar seçimini ekle.
      const r = await fetch("/api/keywords/serp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ keyword, gl: "tr", hl: "tr" }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Analiz başarısız");
      setS({ keyword, data: d, error: null, loading: false });
    } catch (e) {
      setS({ keyword, data: null, error: e instanceof Error ? e.message : "Analiz başarısız", loading: false });
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Google ilk sayfası ne yazıyor?" description="Bir kelimenin ilk 10 sonucunu okur: kelime sayısı, alt başlıklar, ortak konular, SSS ve tablo kullanımı, AI Overview. Yazına buradan başla." />
      <Card>
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            run(q);
          }}
        >
          <label htmlFor="serp-q" className="sr-only">Anahtar kelime</label>
          <input id="serp-q" className={INPUT} value={q} onChange={(e) => setQ(e.target.value)} placeholder="ör. en iyi koşu ayakkabısı" maxLength={120} />
          <button type="submit" className={`${BTN1} h-9 justify-center sm:w-36`} disabled={s?.loading || q.trim().length < 2}>
            {s?.loading ? "Okunuyor…" : "Analiz et"}
          </button>
        </form>
        {!serpAvailable && <p className="mt-2 text-xs text-sub">Google sonuçlarını okumak için SerpApi bağlantısı gerekir (her analiz 1 arama).</p>}
      </Card>
      {s && (
        <Card>
          <SerpReport {...s} serpAvailable={serpAvailable} onRelated={run} />
        </Card>
      )}
    </div>
  );
}
