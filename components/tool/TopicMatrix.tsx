"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { GeoRunResult } from "@/types";
import { topicMatrix, type TopicRow } from "@/lib/topic-matrix";
import { brandMentioned, type BrandNames } from "@/lib/text-match";
import { ENGINE_META } from "@/components/tool/MonitorBits";
import { BTN2, CARD, Drawer, StandardTable } from "@/components/ui";

/** GEO → Rakipler ve kaynaklar → "Konular": her konuda sen ve rakipler kaç cevapta, kim önde. AI yok. */
export default function TopicMatrix({ runs, own, rivals }: { runs: GeoRunResult[]; own: BrandNames; rivals: BrandNames[] }) {
  const brands = useMemo(() => [own, ...rivals.slice(0, 4)], [own, rivals]);
  const rows = useMemo(() => topicMatrix(runs, own, brands.slice(1)), [runs, own, brands]);
  const [open, setOpen] = useState<TopicRow | null>(null);
  const pct = (h: number, n: number) => `%${Math.round((h / n) * 100)}`;
  const lost = rows.filter((r) => r.gap > 0).slice(0, 3);

  if (rows.length < 2)
    return <p className="text-[13px] text-sub">Konu karşılaştırması için soruların en az iki konuya ayrılmış olması gerekir (Prompt kütüphanesinde konu ata).</p>;

  const writeHref = (r: TopicRow) =>
    `/editor?write=1&kw=${encodeURIComponent(r.topic)}&note=${encodeURIComponent(
      `AI asistanları "${r.topic}" konusundaki sorularda ${brands[r.leader ?? 0].name} markasını daha çok öneriyor. Bu soruları doğrudan cevaplayan bir yazı: ${r.prompts.slice(0, 4).join(" | ")}`
    )}`;

  return (
    <div className="space-y-4">
      {lost.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold">Ne yapmalı?</h3>
          <div className="grid gap-3 md:grid-cols-3">
            {lost.map((r) => (
              <div key={r.topic} className={`${CARD} flex flex-col p-4`}>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-danger-ink">{brands[r.leader!].name} önde</div>
                <h4 className="mt-1.5 text-sm font-semibold">{r.topic}</h4>
                <p className="mt-1 flex-1 text-[13px] text-sub">
                  {r.n} cevabın {r.hits[r.leader!]} tanesinde {brands[r.leader!].name}, {r.hits[0]} tanesinde sen geçiyorsun. Bu konudaki {r.prompts.length} soruyu cevaplayan bir içerik farkı kapatır.
                </p>
                <div className="mt-3 flex justify-end">
                  <Link href={writeHref(r)} className={BTN2}>
                    Yazı yaz
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <StandardTable
        columns={[
          { header: "Konu", cell: (r: TopicRow) => <div className="font-medium">{r.topic}<div className="text-xs font-normal text-sub">{r.prompts.length} soru · {r.n} cevap</div></div> },
          ...brands.map((b, i) => ({
            header: i === 0 ? `${b.name} (sen)` : b.name,
            align: "right" as const,
            cell: (r: TopicRow) => (
              <span className={r.hits[i] > 0 && r.hits[i] === Math.max(...r.hits) ? `rounded-md px-1.5 py-0.5 font-semibold ${i === 0 ? "bg-accent/10 text-accent" : "bg-danger/10 text-danger-ink"}` : r.hits[i] ? "" : "text-sub"}>
                {pct(r.hits[i], r.n)}
              </span>
            ),
          })),
          { header: "Fark", align: "right", cell: (r: TopicRow) => (r.gap > 0 ? <span className="text-danger-ink">−{Math.round(r.gap * 100)} puan</span> : r.leader === 0 ? <span className="text-seo-ink">{r.hits.filter((h) => h === r.hits[0]).length > 1 ? "berabere" : "lider"}</span> : <span className="text-sub">—</span>) },
        ]}
        rows={rows}
        rowKey={(r: TopicRow) => r.topic}
        onRowClick={(r: TopicRow) => setOpen(r)}
      />
      <p className="text-[11px] text-sub">Yüzde = o konudaki cevapların kaçında marka anıldı. Son testten hesaplanır; AI kullanmaz.</p>

      <Drawer isOpen={!!open} onClose={() => setOpen(null)} size="xl" eyebrow={open ? `${open.prompts.length} soru · ${open.n} cevap` : ""} title={open?.topic ?? ""}>
        {open && (
          <div className="space-y-3">
            {open.prompts.map((p) => {
              const rs = runs.filter((r) => r.promptText === p);
              return (
                <div key={p} className="rounded-xl border border-border p-3">
                  <div className="text-[13px] font-medium">{p}</div>
                  <div className="mt-2 space-y-1">
                    {rs.map((r, i) => (
                      <div key={i} className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="w-20 shrink-0 text-sub">{ENGINE_META[r.engine]?.name ?? r.engine}</span>
                        {brands.map((b, j) => {
                          const hit = j === 0 ? r.mentioned : brandMentioned(r.responseText, b);
                          return (
                            <span key={b.name} className={`rounded-md px-1.5 py-0.5 ${hit ? (j === 0 ? "bg-accent/10 text-accent" : "bg-danger/10 text-danger-ink") : "bg-muted text-sub line-through"}`}>
                              {b.name}
                            </span>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
            <div className="flex justify-end pt-1">
              <Link href={writeHref(open)} className={BTN2}>
                Bu konuya yazı yaz
              </Link>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
