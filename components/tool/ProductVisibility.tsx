"use client";

import { useEffect, useState } from "react";
import type { ProductDetail as ProductRow, ProductSharePoint, ShoppingCardRow } from "@/lib/product-visibility";
import { Card, CardHeader } from "@/components/ui";
import { EngineDot } from "@/components/tool/MonitorBits";

/** Peec'teki alışveriş görünürlüğünün karşılığı: AI cevaplarında hangi ürünler öneriliyor (adlar AI'dan, sayım koddan). */
export default function ProductVisibility({ testAt }: { testAt?: string | null }) {
  const [rows, setRows] = useState<ProductRow[] | null>(null);
  const [answers, setAnswers] = useState(0);
  const [brand, setBrand] = useState("");
  const [state, setState] = useState<"loading" | "writing" | "ready" | "error" | "none">("loading");
  const [msg, setMsg] = useState("");
  const [trend, setTrend] = useState<ProductSharePoint[]>([]);
  const [shop, setShop] = useState<{ measured: number | null; withCards: number; cards: ShoppingCardRow[] } | null>(null);
  const [scope, setScope] = useState("all"); // all | unbranded | topic:<ad>

  useEffect(() => {
    let off = false;
    (async () => {
      const g = await fetch("/api/geo/products").then((r) => (r.ok ? r.json() : null)).catch(() => null);
      if (off) return;
      if (!g || g.answers == null) return setState("none");
      setAnswers(g.answers);
      setBrand(g.brand ?? "");
      setTrend(g.trend ?? []);
      setShop(g.shopping ?? null);
      if (g.products) return setRows(g.products), setState("ready");
      setState("writing");
      const r = await fetch("/api/geo/products", { method: "POST" });
      const d = await r.json().catch(() => ({}));
      if (off) return;
      if (r.ok) {
        setRows(d.products ?? []);
        setTrend(d.trend ?? []);
        setShop(d.shopping ?? null);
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
  const topics = [...new Set((rows ?? []).flatMap((r) => Object.keys(r.topics ?? {})))].sort();
  const countOf = (r: ProductRow) => (scope === "all" ? r.answers : scope === "unbranded" ? (r.unbranded ?? 0) : (r.topics?.[scope.slice(6)] ?? 0));
  const shown = (rows ?? []).filter((r) => countOf(r) > 0).sort((a, b) => countOf(b) - countOf(a));
  const now = trend[trend.length - 1];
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
          {now && (
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <Stat label="Ürün öneren cevap" value={`%${now.rate}`} hint={`${now.answers} cevaptan`} />
              <Stat label="Cevap başına ürün" value={String(now.perAnswer).replace(".", ",")} hint="ürün öneren cevaplarda" />
              <Stat label={`${brand} ürünü geçen cevap`} value={`%${now.own}`} hint="en az bir ürünün" />
            </div>
          )}
          {trend.length > 1 && (
            <div className="mt-3">
              <div className="text-xs text-sub">Testlere göre ürün öneren cevap oranı (koyu: senin ürünlerin). Eski testler bugünkü ürün listesiyle ölçülür.</div>
              <div className="mt-1.5 flex h-16 items-end gap-1" role="img" aria-label={`Ürün öneren cevap oranı: ${trend.map((t) => `%${t.rate}`).join(", ")}`}>
                {trend.slice(-20).map((t) => (
                  <div key={t.at} className="relative flex-1 rounded-sm bg-muted" style={{ height: `${Math.max(t.rate, 2)}%` }} title={`${new Date(t.at).toLocaleDateString("tr-TR")}: %${t.rate} ürün, %${t.own} senin ürünün`}>
                    <div className="absolute inset-x-0 bottom-0 rounded-sm bg-accent" style={{ height: t.rate ? `${(t.own / t.rate) * 100}%` : 0 }} />
                  </div>
                ))}
              </div>
            </div>
          )}
          <label className="mt-3 flex items-center gap-2 text-xs text-sub">
            Sorular
            <select value={scope} onChange={(e) => setScope(e.target.value)} className="rounded-md border border-border bg-panel px-2 py-1 text-sm text-ink">
              <option value="all">Tümü</option>
              <option value="unbranded">Markasız sorular</option>
              {topics.map((t) => <option key={t} value={`topic:${t}`}>Konu: {t}</option>)}
            </select>
          </label>
          {!shown.length ? <p className="mt-3 text-sm text-sub">Bu sorularda ürün adı geçmiyor.</p> : (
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
                {shown.slice(0, 15).map((r) => (
                  <tr key={r.name} className="border-t border-border align-top">
                    <td className="py-2 pr-3">
                      <div className={r.own ? "font-semibold text-ink" : "text-ink"}>{r.name}</div>
                      <div className="text-xs text-sub">{r.own ? `${r.brand} (sen)` : r.brand}</div>
                      {r.prompts?.length ? <div className="mt-0.5 max-w-[22rem] truncate text-xs text-sub" title={r.prompts.join(" · ")}>Soru: {r.prompts[0]}</div> : null}
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">{countOf(r)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{r.firsts ?? 0}</td>
                    <td className="py-2 pr-3 whitespace-nowrap tabular-nums text-ink">{r.prices?.length ? r.prices.join(" · ") : <span className="text-sub">—</span>}</td>
                    <td className="py-2 pr-3 text-xs text-sub">{r.stores?.length ? r.stores.join(", ") : "—"}</td>
                    <td className="py-2"><span className="flex gap-1">{r.engines.map((e) => <EngineDot key={e} engine={e} size={14} />)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}
          <p className="mt-2 text-xs text-sub">Fiyatlar AI&apos;ın cevapta söylediği rakamlardır, güncel mağaza fiyatı değildir; yanlış ya da eskiyse ürün sayfanda ve mağazalarda fiyatın açık ve güncel olduğunu kontrol et.</p>
        </>
      )}
      {state !== "loading" && <div className="mt-5 border-t border-border pt-4">
        <h3 className="text-sm font-semibold text-ink">ChatGPT alışveriş kartları</h3>
        {!shop || shop.measured == null ? (
          <p className="mt-1 text-xs text-sub">
            ChatGPT arayüzünde çıkan ürün kartları (görsel, fiyat, puan, satıcı) bu testte ölçülmedi. ChatGPT cevapları arayüzden (DataForSEO) alınınca burada görünür; OpenAI API bu kartları vermez.
          </p>
        ) : !shop.cards.length ? (
          <p className="mt-1 text-xs text-sub">ChatGPT&apos;nin {shop.measured} cevabının hiçbirinde ürün kartı çıkmadı.</p>
        ) : (
          <>
            <p className="mt-1 text-xs text-sub">
              ChatGPT&apos;nin {shop.measured} cevabının {shop.withCards} tanesinde (%{Math.round((shop.withCards / shop.measured) * 100)}) ürün kartı çıktı. Fiyat ve puan kartta gösterilen haliyle.
            </p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {shop.cards.slice(0, 12).map((c) => (
                <li key={c.title} className={`flex gap-3 rounded-lg border p-2.5 ${c.own ? "border-accent/40 bg-accent/5" : "border-border"}`}>
                  {c.image ? <img src={c.image} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded object-contain bg-white" /> : <div className="h-14 w-14 shrink-0 rounded bg-muted" />}
                  <div className="min-w-0 text-xs">
                    <div className="truncate text-sm font-medium text-ink" title={c.title}>{c.title}{c.own ? " (sen)" : ""}</div>
                    <div className="text-sub">{c.answers} cevapta{c.prices.length ? ` · ${c.prices.join(" / ")}` : ""}</div>
                    <div className="truncate text-sub">
                      {c.rating ? `★ ${c.rating.value.toLocaleString("tr-TR")}/${c.rating.max}${c.rating.votes ? ` (${c.rating.votes})` : ""} · ` : ""}
                      {c.merchants ?? c.domain ?? ""}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>}
    </Card>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-lg border border-border px-3 py-2">
      <div className="text-xs text-sub">{label}</div>
      <div className="text-lg font-semibold tabular-nums text-ink">{value}</div>
      <div className="text-xs text-sub">{hint}</div>
    </div>
  );
}
