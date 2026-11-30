"use client";

import { useEffect, useState } from "react";
import type { ProductDetail as ProductRow } from "@/lib/product-visibility";
import { Card, CardHeader } from "@/components/ui";
import { EngineDot } from "@/components/tool/MonitorBits";

/** Peec'teki alışveriş görünürlüğünün karşılığı: AI cevaplarında hangi ürünler öneriliyor (adlar AI'dan, sayım koddan). */
export default function ProductVisibility({ testAt }: { testAt?: string | null }) {
  const [rows, setRows] = useState<ProductRow[] | null>(null);
  const [answers, setAnswers] = useState(0);
  const [brand, setBrand] = useState("");
  const [state, setState] = useState<"loading" | "writing" | "ready" | "error" | "none">("loading");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    let off = false;
    (async () => {
      const g = await fetch("/api/geo/products").then((r) => (r.ok ? r.json() : null)).catch(() => null);
      if (off) return;
      if (!g || g.answers == null) return setState("none");
      setAnswers(g.answers);
      setBrand(g.brand ?? "");
      if (g.products) return setRows(g.products), setState("ready");
      setState("writing");
      const r = await fetch("/api/geo/products", { method: "POST" });
      const d = await r.json().catch(() => ({}));
      if (off) return;
      if (r.ok) {
        setRows(d.products ?? []);
        setState("ready");
        window.dispatchEvent(new Event("epicsem:usage-changed"));
      } else {
        setMsg(d.error ?? "Ürünler çıkarılamadı");
        setState("error");
      }
    })();
    return () => {
      off = true;
    };
  }, [testAt]);

  if (state === "none") return null;
  const own = (rows ?? []).filter((r) => r.own);
  const rival = (rows ?? []).filter((r) => !r.own);
  return (
    <Card>
      <CardHeader
        title="AI hangi ürünleri öneriyor?"
        subtitle={`Son testin ${answers} cevabında adı geçen ürünler. Ürün adlarını AI çıkarır; her ad cevaplarda doğrulanıp kodla sayılır, geçmeyen ad listeye girmez.`}
      />
      {state !== "ready" ? (
        <p className={`mt-3 text-sm ${state === "error" ? "text-danger-ink" : "text-sub"}`} aria-busy={state !== "error"}>
          {state === "writing" ? "Ürünler çıkarılıyor… (1 AI sorgusu, bu test için bir kez)" : state === "error" ? msg : "Yükleniyor…"}
        </p>
      ) : !rows?.length ? (
        <p className="mt-3 text-sm text-sub">Cevaplarda belirli bir ürün adı geçmiyor; AI yalnızca markaları öneriyor.</p>
      ) : (
        <>
          {rival[0] && (
            <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-sm text-ink">
              En çok önerilen ürün <b>{rows[0].name}</b> ({rows[0].brand}, {rows[0].answers} cevap).{" "}
              {own.length ? (
                <>
                  {brand}'in en çok önerilen ürünü <b>{own[0].name}</b> ({own[0].answers} cevap).
                </>
              ) : (
                <>{brand}'in hiçbir ürünü adıyla önerilmiyor; AI markayı anıyor ama belirli bir ürün göstermiyor.</>
              )}
            </p>
          )}
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-sub">
                <tr>
                  <th className="py-1.5 pr-3 font-medium">Ürün</th>
                  <th className="pr-3 text-right font-medium">Cevap</th>
                  <th className="pr-3 text-right font-medium" title="Cevapta ilk önerilen ürün olduğu cevap sayısı">İlk sırada</th>
                  <th className="pr-3 font-medium" title="AI'ın bu ürün için söylediği fiyat, cevaptaki haliyle">AI&apos;ın söylediği fiyat</th>
                  <th className="pr-3 font-medium">Mağazalar</th>
                  <th className="font-medium">Motor</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 15).map((r) => (
                  <tr key={r.name} className="border-t border-border align-top">
                    <td className="py-2 pr-3">
                      <div className={r.own ? "font-semibold text-ink" : "text-ink"}>{r.name}</div>
                      <div className="text-xs text-sub">{r.own ? `${r.brand} (sen)` : r.brand}</div>
                      {r.prompts?.length ? <div className="mt-0.5 max-w-[22rem] truncate text-xs text-sub" title={r.prompts.join(" · ")}>Soru: {r.prompts[0]}</div> : null}
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">{r.answers}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{r.firsts ?? 0}</td>
                    <td className="py-2 pr-3 whitespace-nowrap tabular-nums text-ink">{r.prices?.length ? r.prices.join(" · ") : <span className="text-sub">—</span>}</td>
                    <td className="py-2 pr-3 text-xs text-sub">{r.stores?.length ? r.stores.join(", ") : "—"}</td>
                    <td className="py-2"><span className="flex gap-1">{r.engines.map((e) => <EngineDot key={e} engine={e} size={14} />)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-sub">Fiyatlar AI&apos;ın cevapta söylediği rakamlardır, güncel mağaza fiyatı değildir; yanlış ya da eskiyse ürün sayfanda ve mağazalarda fiyatın açık ve güncel olduğunu kontrol et.</p>
        </>
      )}
    </Card>
  );
}
