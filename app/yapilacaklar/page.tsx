"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ToolPageHeader from "@/components/ToolPageHeader";
import { ErrorBlock } from "@/components/ui";
import { StatusButtons, TAG } from "@/components/tool/GeoSummaryCard";
import { planBucket, type ActionItem, type ActionStatus } from "@/lib/action-items";
import { useProject } from "@/components/ProjectProvider";

type Group = "teknik" | "onpage" | "offpage" | "geo";
// İş anahtarının öneki → kaynak, filtre grubu ve işi yapacağın araç.
const SOURCES: { re: RegExp; label: string; group: Group; href: string }[] = [
  { re: /^site /, label: "Teknik SEO", group: "teknik", href: "/import" },
  { re: /^teknik /, label: "AI erişimi", group: "teknik", href: "/geo" },
  { re: /^sira /, label: "Sıralama", group: "onpage", href: "/serp" },
  { re: /^sayfa /, label: "Sayfa", group: "onpage", href: "/geo" },
  { re: /^yazi /, label: "İçerik", group: "onpage", href: "/calendar" },
  { re: /^kaynak /, label: "Dış kaynak", group: "offpage", href: "/geo" },
  { re: /^aio /, label: "AI Overviews", group: "geo", href: "/geo" },
];
const sourceOf = (key: string) => SOURCES.find((s) => s.re.test(key)) ?? { label: "GEO", group: "geo" as Group, href: "/geo" };
const FILTERS: { key: Group | "all"; label: string }[] = [
  { key: "all", label: "Tümü" },
  { key: "teknik", label: "Teknik" },
  { key: "onpage", label: "On-page" },
  { key: "offpage", label: "Off-page" },
  { key: "geo", label: "GEO" },
];
const W: Record<string, number> = { yüksek: 3, orta: 2, düşük: 1 };
const BUCKET = { hafta: "Bu hafta", ay: "Bu ay", çeyrek: "90 gün içinde" } as const;
// Önce yapılıyor, sonra etki ÷ efor (yüksek etkili kolay işler başa).
const score = (x: ActionItem) => (x.status === "doing" ? 100 : 0) + (W[x.impact] ?? 1) / (W[x.effort] ?? 2);

/** Öneri motoru: site taraması, sıra takibi ve AI görünürlük testlerinden çıkan işler tek listede. */
export default function TodoPage() {
  const { project, ready } = useProject();
  const [items, setItems] = useState<ActionItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Group | "all">("all");
  const [open, setOpen] = useState<number | null>(null);
  const [showDone, setShowDone] = useState(false);

  useEffect(() => {
    if (!ready) return;
    setItems(null);
    fetch("/api/actions")
      .then(async (r) => (r.ok ? r.json() : Promise.reject(new Error((await r.json().catch(() => ({}))).error ?? "Liste yüklenemedi"))))
      .then((d) => setItems(d.items ?? []))
      .catch((e) => (setError(e instanceof Error ? e.message : "Liste yüklenemedi"), setItems([])));
  }, [ready, project?.domain]);

  async function setStatus(id: number, status: ActionStatus) {
    setItems((xs) => (status === "dismissed" ? xs?.filter((x) => x.id !== id) : xs?.map((x) => (x.id === id ? { ...x, status } : x))) ?? null);
    await fetch("/api/geo/action-items", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) }).catch(() => undefined);
  }

  const inFilter = (items ?? []).filter((x) => filter === "all" || sourceOf(x.key).group === filter);
  const active = inFilter.filter((x) => x.status !== "done").sort((a, b) => score(b) - score(a));
  const done = inFilter.filter((x) => x.status === "done");
  const count = (g: Group | "all") => (items ?? []).filter((x) => x.status !== "done" && (g === "all" || sourceOf(x.key).group === g)).length;

  return (
    <div className="space-y-6">
      <ToolPageHeader
        breadcrumbLabel="Yapılacaklar"
        title="Sıradaki işin ne?"
        body="Site taraması, sıra takibi ve AI görünürlük testlerinden çıkan işler tek listede, en etkili ve en kolaydan başlayarak. Sorunları kod bulur; düzelttiğin sorun bir sonraki taramada görünmezse iş kendiliğinden kapanır."
      />

      <ErrorBlock message={error} />

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Kaynağa göre süz">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            role="tab"
            aria-selected={filter === f.key}
            onClick={() => setFilter(f.key)}
            className={`rounded-lg border px-3 py-1.5 text-[13px] ${filter === f.key ? "border-accent/40 bg-accent/10 font-medium text-ink" : "border-border bg-panel text-sub hover:text-ink"}`}
          >
            {f.label} <span className="tabular-nums text-sub">{count(f.key)}</span>
          </button>
        ))}
      </div>

      {items === null ? (
        <div className="h-64 animate-pulse rounded-2xl bg-muted" />
      ) : active.length === 0 && done.length === 0 ? (
        <div className="rounded-2xl border border-border bg-panel px-5 py-10 text-center shadow-[0_1px_2px_rgba(13,18,28,0.05)]">
          <div className="text-sm font-semibold">Henüz iş yok</div>
          <p className="mx-auto mt-1 max-w-md text-[13px] text-sub">İşler araçlardan gelir: sitenin taranması, takip edilen kelimeler ve AI görünürlük testleri.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2 text-[13px]">
            <Link href="/import" className="rounded-lg border border-border px-3 py-1.5 hover:bg-muted">Siteyi tara</Link>
            <Link href="/rankings" className="rounded-lg border border-border px-3 py-1.5 hover:bg-muted">Kelime ekle</Link>
            <Link href="/geo" className="rounded-lg border border-border px-3 py-1.5 hover:bg-muted">GEO testi</Link>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-panel shadow-[0_1px_2px_rgba(13,18,28,0.05)]">
          {active.length === 0 && <p className="px-5 py-6 text-sm text-sub">Bu grupta açık iş yok.</p>}
          <ul className="divide-y divide-border">
            {active.map((x) => {
              const src = sourceOf(x.key);
              const isOpen = open === x.id;
              return (
                <li key={x.id} className="px-5 py-3.5">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 w-24 shrink-0 text-xs font-medium text-sub">{src.label}</span>
                    <div className="min-w-0 flex-1">
                      <button type="button" onClick={() => setOpen(isOpen ? null : x.id)} aria-expanded={isOpen} className="text-left text-sm text-ink hover:text-accent">
                        {x.title}
                      </button>
                      {isOpen && <p className="mt-1.5 whitespace-pre-line text-[13px] leading-relaxed text-sub">{x.why}</p>}
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                        <span className={`rounded-md px-1.5 py-0.5 ${TAG[x.impact] ?? TAG.düşük}`}>Etki: {x.impact}</span>
                        <span className="rounded-md bg-muted px-1.5 py-0.5 text-sub">Efor: {x.effort}</span>
                        <span className="text-sub">{BUCKET[planBucket(x.impact, x.effort).bucket]}</span>
                        <StatusButtons item={x} onSet={setStatus} />
                        <Link href={src.href} className="text-accent hover:underline">
                          Aracı aç →
                        </Link>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          {done.length > 0 && (
            <div className="border-t border-border px-5 py-3">
              <button type="button" onClick={() => setShowDone((v) => !v)} aria-expanded={showDone} className="text-xs font-medium text-sub hover:text-ink">
                {showDone ? "Yapılanları gizle" : `Yapılanları göster (${done.length})`}
              </button>
              {showDone && (
                <ul className="mt-2 space-y-1.5">
                  {done.map((x) => (
                    <li key={x.id} className="flex items-start gap-3 text-[13px] text-sub">
                      <span className="w-24 shrink-0 text-xs">{sourceOf(x.key).label}</span>
                      <span className="min-w-0 flex-1 line-through decoration-border">{x.title}</span>
                      <button type="button" onClick={() => setStatus(x.id, "open")} className="shrink-0 text-xs hover:text-ink">
                        Geri aç
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
