"use client";

import Link from "next/link";
import { BTN1 } from "@/components/ui";
import type { SerpAnalysis } from "@/lib/serp";

export type { SerpAnalysis };

const chip = "inline-flex h-8 items-center gap-1.5 rounded-[9px] px-3 text-[13px] font-medium whitespace-nowrap bg-panel text-sub shadow-[inset_0_0_0_1px_#E4E5E8] hover:text-ink";

/** Kelimeyi, rakiplerin ortak başlıkları ve "şunu da soruyor" sorularıyla Editöre taşır. */
export function serpEditorLink(keyword: string, s?: SerpAnalysis | null) {
  const params = new URLSearchParams({ new: keyword });
  if (s) {
    if (s.commonTopics.length) params.set("h", s.commonTopics.slice(0, 6).map((t) => t.topic).join("|"));
    if (s.peopleAlsoAsk.length) params.set("faq", s.peopleAlsoAsk.slice(0, 5).join("|"));
    if (s.avgWords) params.set("words", String(s.avgWords));
  }
  return `/editor?${params}`;
}

/** Google ilk sayfa analizi (Anahtar Kelime çekmecesi ve SERP Analizi sayfası ortak kullanır). */
export default function SerpReport({ keyword, data, error, loading, serpAvailable, onRelated }: { keyword: string; data: SerpAnalysis | null; error: string | null; loading: boolean; serpAvailable: boolean; onRelated?: (q: string) => void }) {
  return (
    <div className="space-y-5 text-[13px]">
      {loading && <p className="text-sub">İlk 10 sonuç ve sayfaları okunuyor (15–30 sn)…</p>}
      {error && (
        <div className="rounded-xl border border-warn/30 bg-warn/5 p-4 text-ink/70">
          {error}
          {!serpAvailable && (
            <p className="mt-2 text-xs text-sub">
              Bu özellik Google sonuçlarını okumak için SerpApi kullanır (her analiz 1 arama).{" "}
              <Link href="/integrations" className="font-medium text-accent">
                Entegrasyonlar
              </Link>
              &apos;dan ücretsiz SerpApi anahtarını bağlayabilir ya da kelimeyi doğrudan Editörde yazabilirsin.
            </p>
          )}
          <Link href={serpEditorLink(keyword)} className={`${BTN1} mt-3`}>
            Editörde yaz
          </Link>
        </div>
      )}
      {data && (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {([
              ["Ort. kelime", data.avgWords ?? "—"],
              ["SSS olan", `%${Math.round(data.faqShare * 100)}`],
              ["Tablo olan", `%${Math.round(data.tableShare * 100)}`],
              ["AI Overview", data.aiOverview ? "Var" : "Yok"],
            ] as const).map(([l, v]) => (
              <div key={l} className="rounded-xl border border-border px-3 py-2">
                <div className="text-xs text-sub">{l}</div>
                <div className="text-lg font-semibold tabular-nums">{v}</div>
              </div>
            ))}
          </div>
          <Link href={serpEditorLink(keyword, data)} className={`${BTN1} w-full justify-center`}>
            Bu yapıyla Editörde yaz (ortak başlıklar + &quot;Şunu da soruyor&quot; SSS olarak)
          </Link>
          {data.commonTopics.length > 0 && (
            <div>
              <div className="mb-1.5 text-xs font-medium text-sub">Rakiplerin ortak alt konuları</div>
              <div className="flex flex-wrap gap-1.5">
                {data.commonTopics.map((t) => (
                  <span key={t.topic} className="rounded-md bg-muted px-2 py-0.5 text-xs">
                    {t.topic} <span className="text-sub">{t.count}/{data!.pages.length}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
          {data.peopleAlsoAsk.length > 0 && (
            <div>
              <div className="mb-1.5 text-xs font-medium text-sub">Kullanıcılar şunu da soruyor</div>
              <ul className="space-y-1">
                {data.peopleAlsoAsk.map((x) => (
                  <li key={x} className="rounded-lg bg-accent/5 px-3 py-1.5">
                    {x}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div>
            <div className="mb-1.5 text-xs font-medium text-sub">İlk sonuçlar</div>
            <div className="divide-y divide-border rounded-xl border border-border">
              {data.pages.map((p) => (
                <div key={p.url} className="flex items-start gap-3 px-3 py-2.5 text-xs">
                  <span className="w-5 shrink-0 font-medium text-sub">{p.position}</span>
                  <div className="min-w-0 flex-1">
                    <a href={p.url} target="_blank" rel="noreferrer" className="block truncate font-medium hover:text-accent">
                      {p.title}
                    </a>
                    <div className="truncate text-sub">
                      {p.domain} · {p.words ?? "?"} kelime · {p.h2.length} H2{p.hasFaq ? " · SSS" : ""}
                      {p.hasTable ? " · tablo" : ""}
                    </div>
                  </div>
                  {p.citability !== null && (
                    <span title="AI alıntılanabilirlik" className={`shrink-0 rounded px-1.5 py-0.5 font-medium ${p.citability >= 65 ? "bg-seo/10 text-seo-ink" : p.citability >= 45 ? "bg-warn/10 text-warn-ink" : "bg-danger/10 text-danger-ink"}`}>
                      {p.citability}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
          {data.relatedSearches.length > 0 && (
            <div>
              <div className="mb-1.5 text-xs font-medium text-sub">İlgili aramalar</div>
              <div className="flex flex-wrap gap-1.5">
                {data.relatedSearches.map((x) => (
                  <button
                    key={x}
                    type="button"
                    onClick={() => onRelated?.(x)}
                    className={chip}
                  >
                    {x}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
