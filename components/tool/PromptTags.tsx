"use client";

import { useEffect, useMemo, useState } from "react";
import type { GeoRunResult } from "@/types";
import { buildGeoReport } from "@/lib/geo-report";
import { autoTags, tagsOf } from "@/lib/prompt-tags";

const CARD = "rounded-2xl border border-border bg-panel shadow-[0_1px_2px_rgba(13,18,28,0.05)]";
const pct = (x: number) => `%${Math.round(x * 100)}`;
type Ref = { name: string; domain: string; aliases?: string[] };

/** GEO → Promptlar: görünürlük etiket bazında (otomatik niyet etiketleri + kullanıcının etiketleri) ve soru etiketleme. */
export function PromptTags({ runs, own, rivals }: { runs: GeoRunResult[]; own: Ref; rivals: Ref[] }) {
  const [custom, setCustom] = useState<Record<string, string[]>>({});
  const [editing, setEditing] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/project/prompt-tags")
      .then((r) => (r.ok ? r.json() : { tags: {} }))
      .then((j) => setCustom(j.tags ?? {}))
      .catch(() => undefined);
  }, []);

  // Bir cevap her etiketinde ayrıca sayılır: rapordaki konu tablosu etiket = konu olarak hesaplanır.
  const rows = useMemo(() => buildGeoReport(runs.flatMap((r) => tagsOf(r.promptText, r.branded, custom).map((t) => ({ ...r, topic: t }))), own, rivals).topics, [runs, custom, own, rivals]);
  const prompts = useMemo(() => [...new Map(runs.map((r) => [r.promptText, r.branded])).entries()], [runs]);

  async function save(prompt: string, value: string) {
    const tags = value.split(",").map((t) => t.trim()).filter(Boolean);
    if ((custom[prompt] ?? []).join(",") === tags.join(",")) return;
    setErr(null);
    try {
      const r = await fetch("/api/project/prompt-tags", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt, tags }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Kaydedilemedi");
      setCustom(j.tags ?? {});
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Kaydedilemedi");
    }
  }

  if (!runs.length) return null;
  return (
    <div className={`${CARD} p-4`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="text-sm font-semibold">Etiketlere göre görünürlük</div>
          <p className="mt-0.5 text-[13px] text-sub">Sorular niyetine göre otomatik etiketlenir (markasız, karşılaştırma, satın alma…); kendi etiketlerini de ekleyebilirsin. Bir soru birden çok etikette sayılır.</p>
        </div>
        <button type="button" onClick={() => setEditing(!editing)} aria-expanded={editing} className="h-8 rounded-[10px] border border-border px-3 text-sm font-medium hover:bg-[#fafafa]">
          {editing ? "Kapat" : "Soruları etiketle"}
        </button>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead className="text-left text-xs text-sub">
            <tr><th className="py-1.5 font-medium">Etiket</th><th className="font-medium">Cevap</th><th className="font-medium">Görünürlük</th><th className="font-medium">İlk sırada</th><th className="font-medium">Lider rakip</th></tr>
          </thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.topic} className="border-t border-border">
                <td className="py-2 font-medium text-ink">{t.topic}</td>
                <td className="tabular-nums text-sub">{t.answers}</td>
                <td className="tabular-nums">{pct(t.visibility)}</td>
                <td className="tabular-nums">{pct(t.winRate)}</td>
                <td className="text-sub">{t.leader ? `${t.leader.name} ${pct(t.leader.visibility)}` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && (
        <div className="mt-4 space-y-2 border-t border-border pt-3">
          <p className="text-xs text-sub">Kendi etiketlerini virgülle ayırarak yaz (ör. Öncelikli, Kampanya); kutudan çıkınca kaydedilir. Gri olanlar otomatik. &quot;Öncelikli&quot; etiketli bir soruda tek motorda bile kaybedersen ya da rakip öne geçerse Genel Bakış&apos;ta uyarı çıkar.</p>
          {err && <p className="text-xs text-danger-ink">{err}</p>}
          {prompts.map(([p, branded]) => (
            <div key={p} className="grid gap-1 sm:grid-cols-[1fr_16rem] sm:items-center sm:gap-3">
              <div className="text-[13px] text-ink">
                {p} <span className="text-xs text-sub">· {autoTags(p, branded).join(", ")}</span>
              </div>
              <input defaultValue={(custom[p] ?? []).join(", ")} onBlur={(e) => save(p, e.target.value)} aria-label={`Etiketler: ${p}`} placeholder="Etiket ekle" className="h-8 rounded-[10px] border border-border bg-panel px-2 text-sm outline-none focus:border-[#BDB4FF]" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
