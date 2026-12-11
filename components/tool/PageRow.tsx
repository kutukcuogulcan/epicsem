"use client";

import type { BulkImportRow } from "@/types";
import { CRITICAL_ISSUES, ISSUE_LABEL } from "@/lib/bulk-labels";
import AiFixSuggest from "./AiFixSuggest";

export function short(u: string) {
  return u.replace(/^https?:\/\/(www\.)?/, "");
}

function Stat({ label, value, bad = false }: { label: string; value: React.ReactNode; bad?: boolean }) {
  return (
    <div className="rounded-lg bg-muted/60 px-3 py-2">
      <div className="text-xs font-medium uppercase tracking-wide text-ink/60">{label}</div>
      <div className={`mt-0.5 text-sm font-medium ${bad ? "text-danger-ink" : "text-ink/80"}`}>{value}</div>
    </div>
  );
}

/** Tablo satırı + tıklayınca açılan Screaming Frog tarzı sayfa ayrıntısı. */
/** cites: son 30 günde AI cevaplarında kaynak gösterilme sayısı; undefined ise sütun gösterilmez. */
export default function PageRow({ row, open, onToggle, cites }: { row: BulkImportRow; open: boolean; onToggle: () => void; cites?: number }) {
  const m = row.metrics;
  const sc = row.statusCode;
  return (
    <>
      <tr onClick={onToggle} className={`cursor-pointer border-t border-border align-top hover:bg-muted/40 ${open ? "bg-muted/40" : ""}`}>
        <td className="max-w-xs truncate px-5 py-2.5 font-medium" title={row.url}>
          <span className="mr-1.5 inline-block text-ink/45">{open ? "▾" : "▸"}</span>
          {short(row.url)}
        </td>
        <td className="py-2.5 pr-3">
          <span className={`rounded-md px-1.5 py-0.5 text-xs font-medium tabular-nums ${sc && sc >= 400 ? "bg-danger/10 text-danger-ink" : sc && sc >= 300 ? "bg-warn/10 text-warn-ink" : sc === 0 ? "bg-danger/10 text-danger-ink" : "bg-muted text-ink/60"}`}>
            {sc === 0 ? "hata" : sc ?? "—"}
          </span>
        </td>
        <td className={`py-2.5 pr-3 tabular-nums ${m?.responseMs && m.responseMs > 1500 ? "text-danger-ink" : "text-ink/60"}`}>{m?.responseMs != null ? `${m.responseMs} ms` : "—"}</td>
        <td className="py-2.5 pr-3 tabular-nums text-ink/60">{row.wordCount ?? "—"}</td>
        <td className="py-2.5 pr-3 tabular-nums text-ink/60">{m ? m.inlinks : "—"}</td>
        <td className="py-2.5 pr-3 tabular-nums text-ink/60">{m?.depth ?? "—"}</td>
        {cites !== undefined && <td className={`py-2.5 pr-3 tabular-nums ${cites ? "font-medium text-ink" : "text-ink/45"}`}>{cites || "—"}</td>}
        <td className="py-2.5 pr-5">
          {row.issues.length === 0 ? (
            <span className="text-xs font-medium text-seo-ink">✓</span>
          ) : (
            <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${row.issues.some((i) => CRITICAL_ISSUES.has(i)) ? "bg-danger/10 text-danger-ink" : "bg-warn/10 text-warn-ink"}`}>{row.issues.length}</span>
          )}
        </td>
      </tr>
      {open && (
        <tr className="bg-muted/20">
          <td colSpan={cites !== undefined ? 8 : 7} className="px-5 pb-5 pt-2">
            {sc !== null && sc >= 200 && sc < 300 && (
              <div className="mb-2 flex justify-end">
                <a href={`/editor?url=${encodeURIComponent(row.url)}`} onClick={(e) => e.stopPropagation()} className="rounded-lg border border-accent/40 px-3 py-1 text-xs font-medium text-accent hover:bg-accent/5">✎ AI SEO Editör'de aç</a>
              </div>
            )}
            {sc !== null && sc >= 200 && sc < 300 && row.issues.length > 0 && (
              <div className="mb-4">
                <AiFixSuggest row={row} />
              </div>
            )}
            <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
              <div className="space-y-2 text-sm">
                <div><span className="text-xs text-ink/60">Title ({row.titleLength ?? 0})</span><div className="font-medium">{row.title ?? <span className="text-danger-ink">yok</span>}</div></div>
                <div><span className="text-xs text-ink/60">Meta açıklama ({row.metaDescriptionLength ?? 0})</span><div className="text-ink/70">{row.metaDescription ?? <span className="text-danger-ink">yok</span>}</div></div>
                <div><span className="text-xs text-ink/60">H1 ({row.h1Count})</span><div className="text-ink/70">{row.h1 ?? <span className="text-danger-ink">yok</span>}</div></div>
                <div><span className="text-xs text-ink/60">Canonical</span><div className="truncate text-ink/70">{row.canonical ?? "—"}</div></div>
                {row.issues.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {row.issues.map((i) => (
                      <span key={i} className={`rounded-md px-1.5 py-0.5 text-xs font-medium ${CRITICAL_ISSUES.has(i) ? "bg-danger/10 text-danger-ink" : "bg-warn/10 text-warn-ink"}`}>{ISSUE_LABEL[i] ?? i}</span>
                    ))}
                  </div>
                )}
              </div>
              {m && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <Stat label="Boyut" value={m.htmlKb != null ? `${m.htmlKb} KB` : "—"} bad={(m.htmlKb ?? 0) > 500} />
                    <Stat label="Görsel / alt'sız" value={`${m.imagesTotal} / ${m.imagesMissingAlt}`} bad={m.imagesMissingAlt > 0} />
                    <Stat label="H2" value={m.h2Count} />
                    <Stat label="İç / dış link" value={`${m.internalOut} / ${m.externalOut}`} />
                    <Stat label="Dil" value={m.lang ?? "—"} bad={!m.lang && sc === 200} />
                    <Stat label="Sitemap" value={m.inSitemap ? "var" : "yok"} />
                  </div>
                  {m.geo?.citability != null && (
                    <div className="rounded-xl border border-border bg-panel px-3 py-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-ink/70">AI alıntılanabilirlik</span>
                        <span className={`font-medium tabular-nums ${m.geo.citability >= 65 ? "text-seo-ink" : m.geo.citability >= 45 ? "text-warn-ink" : "text-danger-ink"}`}>{m.geo.citability}/100</span>
                      </div>
                      {m.geo.citabilityTop.length > 0 && <div className="mt-0.5 text-ink/60">Önce: {m.geo.citabilityTop.join(" · ")}</div>}
                      {!!m.geo.weakPassages?.length && (
                        <div className="mt-2 border-t border-border pt-2">
                          <div className="mb-1 text-xs font-medium uppercase tracking-wide text-ink/60">
                            En zayıf bölümler · {m.geo.passageCount} bölüm, ort. {m.geo.passageAvg}
                          </div>
                          <ul className="space-y-1">
                            {m.geo.weakPassages.map((p) => (
                              <li key={p.heading}>
                                <span className={`mr-1.5 rounded px-1 py-px text-xs font-medium tabular-nums ${p.score >= 65 ? "bg-seo/10 text-seo-ink" : p.score >= 50 ? "bg-warn/10 text-warn-ink" : "bg-danger/10 text-danger-ink"}`}>{p.score}</span>
                                <span className="font-medium text-ink/75">{p.heading}</span>
                                <span className="block pl-7 text-xs text-ink/60">{p.tip}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="text-xs text-ink/60">
                    <span className="text-ink/60">Schema: </span>
                    {m.schemaTypes.length ? m.schemaTypes.join(", ") : <span className="text-warn-ink">yok</span>}
                    {row.metaRobots && <><span className="ml-3 text-ink/60">Robots: </span>{row.metaRobots}</>}
                    {m.redirectTarget && <><span className="ml-3 text-ink/60">→ </span>{short(m.redirectTarget)}</>}
                  </div>
                  {m.brokenOutlinks.length > 0 && (
                    <div className="text-xs">
                      <div className="font-medium text-danger-ink">Kırık sayfalara giden linkler</div>
                      {m.brokenOutlinks.slice(0, 5).map((u) => (
                        <div key={u} className="truncate text-ink/60">{short(u)}</div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

