"use client";

import { useEffect, useState } from "react";
import { fetchUsage } from "@/lib/usage-client";

interface UsageData {
  plan: string;
  demoMode: boolean;
  engineQueries: { used: number; limit: number };
  contentGenerations: { used: number; limit: number };
  pageAnalyses: { used: number; limit: number };
  promptSuggestions: { used: number; limit: number };
}

const METRIC_LABEL = {
  engineQueries: "AI motor sorgusu",
  contentGenerations: "yazı",
  pageAnalyses: "sayfa analizi",
  promptSuggestions: "prompt önerisi",
} as const;

/** Read-only usage indicator — fetches /api/usage. Renders nothing while loading or signed out. */
export default function UsageMeter({ metric }: { metric: keyof typeof METRIC_LABEL }) {
  const [data, setData] = useState<UsageData | null>(null);

  useEffect(() => {
    const load = () =>
      fetchUsage().then((d) => d && setData(d));
    load();
    // Kota harcayan bir işlem bitince (ör. GEO testi) sayfa "epicsem:usage-changed" olayı yayar.
    window.addEventListener("epicsem:usage-changed", load);
    return () => window.removeEventListener("epicsem:usage-changed", load);
  }, []);

  if (!data) return null;
  const m = data[metric];
  const pct = m.limit > 0 ? Math.min(100, Math.round((m.used / m.limit) * 100)) : 0;

  return (
    <p className="text-xs text-ink/60">
      Bu ay: {m.used}/{m.limit >= 1e9 ? "sınırsız" : m.limit} {METRIC_LABEL[metric]} kullanıldı
      {data.demoMode && <span> (demo modda sayılmaz — gerçek API anahtarı bağlandığında geçerli olur)</span>}
      {pct >= 90 && !data.demoMode && <span className="text-warn-ink"> — limite yaklaşıyorsunuz</span>}
    </p>
  );
}
