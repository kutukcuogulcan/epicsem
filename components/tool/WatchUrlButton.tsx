"use client";

import Link from "next/link";
import { useState } from "react";

/** Bir sayfayı Sayfa İzleme'ye ekler ve ilk kontrolü (başlangıç kaydı) hemen yapar. */
export function WatchUrlButton({ url, label = "AI kaynağı" }: { url: string; label?: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  async function watch() {
    setState("busy");
    try {
      const u = new URL(url);
      [...u.searchParams.keys()].filter((k) => k.startsWith("utm_")).forEach((k) => u.searchParams.delete(k)); // ChatGPT ?utm_source=openai ekliyor
      const host = u.hostname.replace(/^www\./, "");
      const r = await fetch("/api/monitor", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: u.toString(), label: `${label} · ${host}` }) });
      const j = await r.json();
      if (!r.ok) throw new Error();
      // Başlangıç kaydı: sonraki günlük kontroller değişikliği buna göre yakalar. Hata olsa da sayfa izlemede kalır.
      await fetch("/api/monitor/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pageId: j.page.id }) }).catch(() => undefined);
      setState("done");
      window.dispatchEvent(new Event("monitor-changed"));
    } catch {
      setState("error");
    }
  }
  if (state === "done") return <Link href="/import#sayfa-izleme" className="whitespace-nowrap text-xs font-medium text-seo-ink hover:underline">İzleniyor →</Link>;
  return (
    <button type="button" onClick={watch} disabled={state === "busy"} title="Bu sayfa değişince (başlık, içerik, şema) haber ver" className="whitespace-nowrap text-xs font-medium text-accent hover:underline disabled:opacity-50">
      {state === "busy" ? "Ekleniyor…" : state === "error" ? "Tekrar dene" : "Değişiklikleri izle"}
    </button>
  );
}
