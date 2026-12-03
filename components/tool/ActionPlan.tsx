"use client";

import { useEffect, useState } from "react";
import { dueDate, planBucket, type ActionItem, type PlanBucket } from "@/lib/action-items";

const COLS: { key: PlanBucket; title: string; hint: string }[] = [
  { key: "hafta", title: "Bu hafta", hint: "Yüksek etkili, hızlı işler" },
  { key: "ay", title: "Bu ay", hint: "Büyük ya da orta etkili işler" },
  { key: "çeyrek", title: "90 gün içinde", hint: "Destekleyici işler" },
];
const fmt = (d: Date) => d.toLocaleDateString("tr-TR", { day: "numeric", month: "short" });

/** Tarihli plan: açık / yapılıyor işler etki × efora göre bu hafta, bu ay, 90 gün; hedef tarihi geçen kırmızı. */
export default function ActionPlan() {
  const [items, setItems] = useState<ActionItem[] | null>(null);
  useEffect(() => {
    fetch("/api/geo/action-items")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => setItems((d.items ?? []).filter((x: ActionItem) => x.status === "open" || x.status === "doing")))
      .catch(() => setItems([]));
  }, []);
  if (!items?.length) return null;
  const now = Date.now();
  return (
    <div className="rounded-2xl border border-border bg-panel p-4 shadow-[0_1px_2px_rgba(13,18,28,0.05)]">
      <div className="text-sm font-semibold">Plan</div>
      <p className="mt-0.5 text-[13px] text-sub">Açık işlerin, etkisine ve eforuna göre sıralı. Hedef tarih işin listeye girdiği günden sayılır; geçenler kırmızı.</p>
      <div className="mt-3 grid gap-4 md:grid-cols-3">
        {COLS.map((c) => {
          const xs = items.filter((x) => planBucket(x.impact, x.effort).bucket === c.key).sort((a, b) => dueDate(a).getTime() - dueDate(b).getTime());
          return (
            <div key={c.key}>
              <div className="text-xs font-medium text-ink">
                {c.title} <span className="text-sub">· {xs.length}</span>
              </div>
              <div className="text-xs text-sub">{c.hint}</div>
              <ul className="mt-2 space-y-2">
                {xs.slice(0, 6).map((x) => {
                  const due = dueDate(x);
                  const late = due.getTime() < now;
                  return (
                    <li key={x.id} className="text-[13px]">
                      <p className="line-clamp-2 text-ink">{x.title}</p>
                      <p className={`text-xs ${late ? "font-medium text-danger-ink" : "text-sub"}`}>
                        {late ? "Gecikti · " : ""}Hedef: {fmt(due)}
                        {x.status === "doing" ? " · yapılıyor" : ""}
                      </p>
                    </li>
                  );
                })}
                {xs.length > 6 && <li className="text-xs text-sub">+{xs.length - 6} iş daha (Özet kartında)</li>}
                {!xs.length && <li className="text-xs text-sub">İş yok</li>}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
