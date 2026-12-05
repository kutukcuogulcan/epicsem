"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** Ana sayfa hero'sundaki "sitenin adresini yaz" kutusu: kurulumu başlatır (/onboarding?url=…&go=1) —
 * site taranır, marka/rakip/sorular çıkarılır, ilk test ve AI özeti hazırlanır. */
export default function HeroUrlForm({ lang = "tr" }: { lang?: "tr" | "en" }) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const v = url.trim();
        router.push(v ? `/onboarding?url=${encodeURIComponent(v)}&go=1` : "/onboarding");
      }}
      className="mx-auto flex w-full max-w-xl flex-col sm:flex-row gap-2 rounded-2xl border border-border bg-panel/90 p-2 shadow-xl shadow-accent/10 backdrop-blur"
    >
      <div className="flex flex-1 items-center gap-2 px-3">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" className="shrink-0 text-ink/45" aria-hidden>
          <circle cx="8" cy="8" r="6.25" />
          <path d="M1.75 8h12.5M8 1.75c1.7 1.8 2.5 3.9 2.5 6.25S9.7 12.45 8 14.25C6.3 12.45 5.5 10.35 5.5 8S6.3 3.55 8 1.75z" />
        </svg>
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder={lang === "en" ? "yoursite.com" : "siteniz.com"}
          aria-label={lang === "en" ? "Your website address" : "Sitenizin adresi"}
          className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-ink/45"
        />
      </div>
      <button
        type="submit"
        className="group inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm font-bold text-white shadow-lg shadow-accent/30 transition-all hover:-translate-y-0.5"
      >
        {lang === "en" ? "Analyze for free" : "Ücretsiz analiz et"}
        <span className="transition-transform group-hover:translate-x-1">→</span>
      </button>
    </form>
  );
}
