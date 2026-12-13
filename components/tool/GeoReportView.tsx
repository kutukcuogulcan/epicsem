"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { actionLabel, type GeoReport } from "@/lib/geo-report";
import { rivalOvertakes, type RunDiff } from "@/lib/geo-diff";
import { ENGINE_META, EngineDot } from "@/components/tool/MonitorBits";
import { Opportunities } from "@/components/tool/AnalystTab";
import { BTN1, BTN2, INPUT, Card, CardHeader, EmptyBlock, ErrorBlock, PageHeader, PageSkeleton } from "@/components/ui";
import { writeGapHref } from "@/lib/geo-loss";
import { useAgencyName } from "@/lib/use-agency-name";
import type { GeoSummary } from "@/lib/geo-summary";
import type { AioReport } from "@/lib/aio-run";
import { ShareButton } from "@/components/tool/ShareButton";
import { reportMarkdown } from "@/lib/geo-report-md";
import { ReportBlocks } from "@/components/tool/ReportBuilder";
import { KpiCards, SourceMix, SovTable, TrendChart } from "@/components/tool/ReportCharts";
import type { ReportExtras } from "@/lib/report-extras";
import { sanitizeLayout, TEMPLATES, type ReportBlockId, type ReportLayout } from "@/lib/report-layout";

const pct = (x: number) => `%${Math.round(x * 100)}`;
const STATUS: Record<string, { label: string; cls: string }> = {
  won: { label: "İlk sırada", cls: "text-seo-ink" },
  mentioned: { label: "Anıldı", cls: "text-ink" },
  lost: { label: "Rakip kazandı", cls: "text-danger-ink" },
  empty: { label: "Kimse anılmadı", cls: "text-sub" },
};

/** "AI neden seni önermiyor?" — son GEO testinin bulguları tek sayfada; tarayıcıdan PDF olarak kaydedilebilir. */
export function GeoReportView({ shareToken }: { shareToken?: string }) {
  const shared = !!shareToken;
  const [d, setD] = useState<{ report: GeoReport | null; brand?: string; domain?: string; createdAt?: string; demo?: boolean; prevAt?: string | null; diff?: RunDiff | null; summary?: GeoSummary | null; siteItems?: { title: string; why: string; impact: string }[]; aio?: AioReport | null; sharedUntil?: string; agency?: string | null; frozenAt?: string | null; layout?: unknown; extras?: ReportExtras } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [agency, setAgency] = useAgencyName();
  const [layout, setLayout] = useState<ReportLayout>(TEMPLATES.tam.layout);
  const [editing, setEditing] = useState(false);

  const load = () => {
    setErr(null);
    fetch(shared ? `/api/share/${encodeURIComponent(shareToken!)}` : "/api/geo/report")
      .then(async (r) => {
        if (!shared && r.status === 401) return void (window.location.href = "/login?next=/geo/rapor");
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Rapor alınamadı");
        setD(j);
        setLayout(sanitizeLayout(j.layout));
      })
      .catch((e) => setErr(e.message));
  };
  useEffect(load, []);

  if (err) return <ErrorBlock message={err} onRetry={load} />;
  if (!d) return <PageSkeleton />;
  const r = d.report;
  if (!r || !r.answers)
    return <EmptyBlock title="Henüz GEO testi yok" description="Rapor, son AI görünürlük testinin cevaplarından hazırlanır." action={shared ? undefined : <Link href="/geo" className={BTN1}>GEO testi yap</Link>} />;
  const own = { name: d.brand ?? "", domain: "" };
  const by = (shared ? d.agency : agency)?.trim();

  const x = d.extras, pk = x?.prevKpi;
  const blocks: Record<ReportBlockId, React.ReactNode> = {
    trend: x && <TrendChart trend={x.trend} />,
    kaynakturu: x && <SourceMix mix={x.sourceMix} />,
    pay: x?.sov && <SovTable sov={x.sov} />,
    skor: (
      <div className="space-y-5">
        <KpiCards visibility={r.visibility} margin={r.confidence?.margin} extras={x} />
        <Card>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <Stat label="İlk sırada" value={pct(r.winRate)} hint="cevapların" />
            <Stat label="Kaybedilen soru" value={`${r.lost.length}/${r.questions}`} />
            <Stat label="Kendi siten kaynak" value={r.sourcedAnswers ? `${r.ownCitedIn}/${r.sourcedAnswers}` : "—"} hint={r.sourcedAnswers ? "kaynaklı cevapta" : "motorlar kaynak göstermedi"} />
          </div>
          {pk && <p className="mt-3 text-xs text-sub">Kartlardaki değişim önceki teste göre (puan). Pay: markanın tüm marka anılmaları içindeki payı. Ortalama sıra: anıldığın cevaplarda kaçıncı geçtiğin (düşük daha iyi).</p>}
          {r.confidence && r.confidence.level !== "yeterli" && <p className="mt-3 text-sm text-sub">{r.confidence.text}</p>}
          {!r.sourcedAnswers && <p className="mt-1 text-sm text-sub">Bu testte hiçbir cevap kaynak göstermedi (motorlar web'de arama yapmadan cevapladı); kaynak ve rakip sayfası bulguları bu yüzden boş. Web aramalı motorlarla (ChatGPT, Gemini, Perplexity) yeni test kaynakları da gösterir.</p>}
        </Card>
      </div>
    ),
    ozet: (
      <>
        {d.summary && (
          <Card>
            <CardHeader title="Özet: ne yapmalı?" />
            <p className="mt-2 text-sm text-ink">{d.summary.headline}</p>
            {d.summary.cause && <p className="mt-1 text-sm text-sub">{d.summary.cause}</p>}
            {d.diff && d.prevAt && rivalOvertakes(d.diff).map((o) => (
              <p key={o.name} className="mt-2 rounded-lg bg-danger/5 px-3 py-2 text-sm text-danger-ink">
                <b>{o.name} seni geçti:</b> önceki testte {o.before} cevapta anılıyordu, şimdi {o.after}; sen {o.ownBefore} → {o.ownAfter} (aynı {d.diff!.compared} cevapta).
              </p>
            ))}
            {d.summary.actions.length > 0 && (
              <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-ink">
                {d.summary.actions.map((a) => <li key={a.action}>{a.action}</li>)}
              </ol>
            )}
            {!!d.summary.articles?.length && (
              <div className="mt-4">
                <p className="text-xs font-medium text-sub">Yazılacak yazılar: AI'ın seni anmadığı sorulara doğrudan cevap verir</p>
                <ul className="mt-1.5 space-y-1.5 text-sm">
                  {d.summary.articles.map((a) => (
                    <li key={a.title}>
                      <span className="font-medium text-ink">{a.title}</span>
                      <span className="block text-sub">Cevapladığı sorular: {a.questions.join(" · ")}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        )}
      </>
    ),
    aio: (
      <>
        {d.aio && (
          <Card>
            <CardHeader
              title="Google AI özeti"
              subtitle={`${d.aio.summary.keywords} kelimenin %${Math.round(d.aio.summary.aioShare * 100)}'inde Google'ın AI özeti çıkıyor; bunların %${Math.round(d.aio.summary.citedShare * 100)}'inde siten kaynak gösteriliyor.`}
            />
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead className="text-left text-xs text-sub">
                  <tr>
                    <th className="py-1.5 font-medium">Kelime</th>
                    <th className="font-medium">AI özeti</th>
                    <th className="font-medium">Kaynak sıran</th>
                    <th className="font-medium">Rakip kaynaklar</th>
                    <th className="text-right font-medium">Google sıran</th>
                  </tr>
                </thead>
                <tbody>
                  {d.aio.rows.map((x) => (
                    <tr key={x.keyword} className="border-t border-border">
                      <td className="py-1.5 pr-3 text-ink">{x.keyword}</td>
                      <td className="pr-3">{x.hasAio ? "Var" : <span className="text-sub">Yok</span>}</td>
                      <td className="pr-3 tabular-nums">{x.ownRef != null ? `${x.ownRef}. kaynak` : x.hasAio ? <span className="text-danger-ink">Değilsin</span> : "—"}</td>
                      <td className="pr-3 text-xs text-sub">{x.rivalRefs.join(", ") || "—"}</td>
                      <td className="text-right tabular-nums">{x.ownRank ?? "20+"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </>
    ),
    site: (
      <>
        {!!d.siteItems?.length && (
          <Card>
            <CardHeader title="Sayfa, site ve dış kaynak işleri" subtitle="Otomatik kontrol: AI'ın baktığı sayfalarındaki eksikler, güncellenmemiş sayfalar ve rakibin olup senin olmadığın dış sayfalar." />
            <ul className="mt-3 space-y-2.5">
              {d.siteItems.map((x) => (
                <li key={x.title} className="text-sm">
                  <p className="font-medium text-ink">{x.title}</p>
                  <p className="text-sub">{x.why}</p>
                  <span className="text-xs text-sub">Etki: {x.impact}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </>
    ),
    analist: (
      <>
        {/* AI analisti: önceliklendirilmiş işler ve brief'ler (daha önce üretildiyse kayıttan gelir, yeni sorgu harcanmaz). */}
        {d.domain && !shared && <Opportunities domain={d.domain} brand={d.brand ?? ""} />}
      </>
    ),
    degisim: (
      <>
        {d.diff && d.prevAt && <Changes diff={d.diff} prevAt={d.prevAt} />}
      </>
    ),
    isler: (
      <>
        {r.actions.length > 0 && (
          <Card>
            <CardHeader title="Veriden çıkan işler" subtitle="Cevaplardan kodla sayıldı: en çok kaybettiğin sorular ve kaynaklar önce." />
            <ol className="mt-3 space-y-3">
              {r.actions.map((a, i) => (
                <li key={i} className="flex gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">{i + 1}</span>
                  <div>
                    <p className="text-sm font-medium text-ink">{a.title}</p>
                    <p className="text-sm text-sub">{a.why}</p>
                    {a.href && <Link href={a.href} className="mt-0.5 inline-block text-sm font-medium text-accent hover:underline print:hidden">{actionLabel(a.href)}</Link>}
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        )}
      </>
    ),
    markalar: (
      <>
        <Card>
          <CardHeader title="Markalar" subtitle="Takip ettiğin markaların kaç cevapta anıldığı ve kaçında ilk sırada olduğu." />
          <table className="mt-3 w-full text-sm">
            <thead className="text-left text-xs text-sub">
              <tr><th className="py-1.5 font-medium">Marka</th><th className="w-1/2 font-medium">Görünürlük</th><th className="text-right font-medium">İlk sırada</th></tr>
            </thead>
            <tbody>
              {r.brands.map((b) => (
                <tr key={b.name} className="border-t border-border">
                  <td className={`py-2 ${b.own ? "font-semibold" : ""}`}>{b.name}{b.own ? " (sen)" : ""}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="h-2 flex-1 rounded-full bg-muted"><div className={`h-2 rounded-full ${b.own ? "bg-accent" : "bg-[#A4A7AE]"}`} style={{ width: pct(b.visibility).slice(1) + "%" }} /></div>
                      <span className="w-10 text-right tabular-nums">{pct(b.visibility)}</span>
                    </div>
                  </td>
                  <td className="text-right tabular-nums">{b.firsts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </>
    ),
    konular: (
      <>
        {r.topics.length > 1 && (
          <Card>
            <CardHeader title="Konulara göre" subtitle="En zayıf konu önce. Lider: o konuda en çok cevapta anılan rakip." />
            <table className="mt-3 w-full text-sm">
              <thead className="text-left text-xs text-sub">
                <tr><th className="py-1.5 font-medium">Konu</th><th className="font-medium">Cevap</th><th className="font-medium">Görünürlük</th><th className="font-medium">İlk sırada</th><th className="font-medium">Lider rakip</th></tr>
              </thead>
              <tbody>
                {r.topics.map((t) => (
                  <tr key={t.topic} className="border-t border-border">
                    <td className="py-2 text-ink">{t.topic}</td>
                    <td className="tabular-nums text-sub">{t.answers}</td>
                    <td className="tabular-nums">{pct(t.visibility)}</td>
                    <td className="tabular-nums">{pct(t.winRate)}</td>
                    <td className="text-sub">{t.leader ? `${t.leader.name} ${pct(t.leader.visibility)}` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </>
    ),
    motorlar: (
      <>
        {(r.byEngine?.length ?? 0) > 1 && (
          <Card>
            <CardHeader title="AI motorlarına göre" subtitle="En zayıf motor önce. Aynı sorular her motora soruldu." />
            <table className="mt-3 w-full text-sm">
              <thead className="text-left text-xs text-sub">
                <tr><th className="py-1.5 font-medium">Motor</th><th className="font-medium">Cevap</th><th className="font-medium">Görünürlük</th><th className="font-medium">İlk sırada</th></tr>
              </thead>
              <tbody>
                {r.byEngine!.map((e) => (
                  <tr key={e.engine} className="border-t border-border">
                    <td className="py-2 text-ink"><span className="inline-flex items-center gap-2"><EngineDot engine={e.engine} size={16} />{ENGINE_META[e.engine]?.name ?? e.engine}</span></td>
                    <td className="tabular-nums text-sub">{e.answers}</td>
                    <td className="tabular-nums">{pct(e.visibility)}</td>
                    <td className="tabular-nums">{pct(e.winRate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </>
    ),
    lider: (
      <>
        {r.leader && r.leader.aheadIn > 0 && (
          <Card>
            <CardHeader
              title={`${r.leader.name} neden önde?`}
              subtitle={`${r.leader.firsts} cevapta ilk sırada, ${r.leader.aheadIn} cevapta senden önce. AI ${r.leader.citedIn} cevapta ${r.leader.name} sitesini kaynak gösterdi, senin siteni ${r.ownCitedIn} cevapta.`}
            />
            {r.leader.pages.length > 0 && (
              <>
                <p className="mt-3 text-xs font-medium text-sub">AI'ın kaynak gösterdiği {r.leader.name} sayfaları</p>
                <ul className="mt-1 space-y-1 text-sm">
                  {r.leader.pages.map((pg) => (
                    <li key={pg.url} className="flex justify-between gap-3">
                      <a href={pg.url} target="_blank" rel="noopener noreferrer" className="truncate text-accent hover:underline">{pg.url.replace(/^https?:\/\/(www\.)?/, "")}</a>
                      <span className="flex shrink-0 gap-3">
                        <span className="tabular-nums text-sub">{pg.count} cevap</span>
                        <Link href={`/geo/karsilastir?rival=${encodeURIComponent(pg.url)}`} className="text-accent hover:underline print:hidden">Karşılaştır</Link>
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p className="mt-3 text-xs font-medium text-sub">Senden önce geldiği cevaplar</p>
            <ul className="mt-1 divide-y divide-border">
              {[...r.leader.ahead.reduce((m, x) => m.set(x.question, [...(m.get(x.question) ?? []), x]), new Map<string, typeof r.leader.ahead>())].map(([question, xs]) => (
                <li key={question} className="py-2 text-sm">
                  <p className="text-ink">{question}</p>
                  <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-sub">
                    {xs.map((x) => (
                      <span key={x.engine} className="inline-flex items-center gap-1.5">
                        <EngineDot engine={x.engine} size={14} />
                        {ENGINE_META[x.engine]?.name ?? x.engine}: {x.ownRank ? `sen ${x.ownRank}.` : "sen yoksun"}
                      </span>
                    ))}
                  </p>
                </li>
              ))}
            </ul>
            {r.leader.aheadIn > r.leader.ahead.length && <p className="mt-1 text-xs text-sub">+{r.leader.aheadIn - r.leader.ahead.length} cevap daha</p>}
          </Card>
        )}
      </>
    ),
    kayip: (
      <>
        {r.lost.length > 0 && (
          <Card>
            <CardHeader title={`Kaybettiğin sorular (${r.lost.length})`} subtitle="En az bir motorda anılmadığın sorular; motor motor kimin öne çıktığı ve AI'ın ne aradığı." />
            <div className="mt-3 divide-y divide-border">
              {r.lost.map((q) => (
                <div key={q.question} className="break-inside-avoid py-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium text-ink">{q.question}</p>
                    <Link className="shrink-0 text-sm text-accent hover:underline print:hidden" href={writeGapHref(q.question, own, q.engines.map((e) => ({ status: e.status, rivals: e.winner ? [{ name: e.winner, rank: 1 }] : [], sources: q.sources })), q.searches)}>Yazısını yaz</Link>
                  </div>
                  <ul className="mt-1.5 space-y-1">
                    {q.engines.map((e, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm">
                        <EngineDot engine={e.engine} size={16} />
                        <span className={STATUS[e.status].cls}>{STATUS[e.status].label}</span>
                        {e.rank && e.rank > 1 && <span className="text-sub">({e.rank}. sırada)</span>}
                        {e.winner && e.status !== "won" && <span className="text-sub">· öne çıkan: {e.winner}</span>}
                      </li>
                    ))}
                  </ul>
                  {q.searches.length > 0 && <p className="mt-1.5 text-xs text-sub">AI'ın aramaları: {q.searches.join(" · ")}</p>}
                  {q.sources.length > 0 && <p className="mt-0.5 text-xs text-sub">Baktığı kaynaklar: {q.sources.join(", ")}</p>}
                </div>
              ))}
            </div>
          </Card>
        )}
      </>
    ),
    kaynak: (
      <>
        {r.gapSources.length > 0 && (
          <Card>
            <CardHeader title="AI'ın baktığı ama seni anmayan kaynaklar" subtitle="Kaybettiğin cevaplarda kaynak gösterilen dış siteler (kendi siten ve rakip siteleri hariç). Sayfaların içeriği okunmadı; sayı, kaç cevapta kaynak olduklarını gösterir." />
            <table className="mt-3 w-full text-sm">
              <tbody>
                {r.gapSources.map((s) => (
                  <tr key={s.domain} className="border-t border-border first:border-0">
                    <td className="py-2 font-medium">{s.domain}</td>
                    <td className="tabular-nums text-sub">{s.count} cevap</td>
                    <td className="text-right text-sub">{s.rivals.length ? `öne çıkan: ${s.rivals.join(", ")}` : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Link href="/backlinks" className="mt-3 inline-block text-sm text-accent hover:underline print:hidden">Bu sitelere ulaşma planı →</Link>
          </Card>
        )}
      </>
    ),
    algi: (
      <>
        {(r.perception.positives.length > 0 || r.perception.negatives.length > 0) && (
          <Card>
            <CardHeader title="AI seni nasıl anlatıyor?" subtitle="Markanın geçtiği cümlelerde rakiplere göre sık kullanılan ifadeler. Yüzde: markanın anıldığı cevapların kaçında geçtiği." />
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <Terms title="Öne çıkan" items={r.perception.positives} />
              <Terms title="Dikkat" items={r.perception.negatives} negative />
            </div>
          </Card>
        )}
      </>
    ),
    alinti: (
      <>
        {(r.quotes?.length ?? 0) > 0 && (
          <Card>
            <CardHeader title="AI ne dedi?" subtitle="Son testteki gerçek cevaplardan, markanın geçtiği ilk cümle. AI cevapları testten teste değişir; örnek olarak okuyun." />
            <ul className="mt-3 space-y-3">
              {r.quotes!.map((q) => (
                <li key={q.question + q.engine} className="border-l-2 border-border pl-3">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-sub">
                    <EngineDot engine={q.engine} size={14} />
                    <span>{ENGINE_META[q.engine]?.name ?? q.engine}</span>
                    <span className={q.won ? STATUS.won.cls : STATUS.lost.cls}>{q.won ? "İlk sıradasın" : `${q.brand} önde, sen yoksun`}</span>
                  </p>
                  <p className="mt-1 text-sm font-medium text-ink">{q.question}</p>
                  <blockquote className="mt-1 text-sm text-sub">“{q.text}”</blockquote>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </>
    ),
    kazanilan: (
      <>
        {r.wonQuestions.length > 0 && (
          <Card>
            <CardHeader title={`Kazandığın sorular (${r.wonQuestions.length})`} subtitle="Tüm motorlarda anıldığın sorular — bu sayfaları güncel tut." />
            <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-ink">
              {r.wonQuestions.map((q) => <li key={q}>{q}</li>)}
            </ul>
          </Card>
        )}
      </>
    ),
  };

  return (
    <div className={`mx-auto max-w-4xl space-y-5 ${shared ? "shared-view" : ""}`}>
      <PageHeader
        back={shared ? undefined : <span className="flex gap-3 print:hidden"><Link href="/geo" className="hover:text-ink hover:underline">← GEO Görünürlük</Link><Link href="/geo/aylik" className="hover:text-ink hover:underline">Aylık rapor</Link></span>}
        title={`${d.brand}: AI görünürlük raporu`}
        description={`${new Date(d.createdAt!).toLocaleDateString("tr-TR")} tarihli testin ${r.questions} sorusu ve ${r.answers} cevabından.${shared ? ` Paylaşılan salt okunur rapor; link ${new Date(d.sharedUntil!).toLocaleDateString("tr-TR")} tarihine kadar geçerli.${d.frozenAt ? ` ${new Date(d.frozenAt).toLocaleDateString("tr-TR")} tarihinde sabitlenmiş sürüm.` : ""}` : ""}${d.demo ? " Demo verisi içerir." : ""}`}
        actions={
          shared ? (
            <div className="share-tools flex gap-2">
              <button className={BTN1} onClick={() => window.print()}>PDF olarak kaydet</button>
            </div>
          ) : (
          <div className="flex flex-wrap gap-2 md:justify-end print:hidden">
            <button type="button" onClick={() => setEditing(!editing)} aria-pressed={editing} className={BTN2}>{editing ? "Düzenlemeyi kapat" : "Raporu düzenle"}</button>
            <ShareButton />
            <button
              className={BTN2}
              title="Notion, Slack ya da bir AI asistanına yapıştırmak için"
              onClick={() => {
                const md = reportMarkdown({ brand: d.brand ?? "", createdAt: d.createdAt!, report: r, summary: d.summary, siteItems: d.siteItems, aio: d.aio, extras: d.extras, layout });
                const a = document.createElement("a");
                a.href = URL.createObjectURL(new Blob([md], { type: "text/markdown;charset=utf-8" }));
                a.download = `${(d.brand ?? "rapor").replace(/[^\p{L}\p{N}]+/gu, "-")}-ai-gorunurluk-${d.createdAt!.slice(0, 10)}.md`;
                a.click();
                URL.revokeObjectURL(a.href);
              }}
            >
              Markdown indir
            </button>
            <button className={BTN1} onClick={() => window.print()}>PDF olarak kaydet</button>
          </div>
          )
        }
      />

      {!shared && (
        <label className="flex flex-wrap items-center gap-2 text-sm text-sub print:hidden">
          Hazırlayan
          <input value={agency} onChange={(e) => setAgency(e.target.value)} placeholder="Ajans adın (PDF'te ve paylaşımda görünür)" className={`${INPUT.replace("w-full", "")} h-8 w-72 max-w-full`} />
        </label>
      )}
      <p className={`text-sm text-sub ${shared && d.agency ? "" : "hidden print:block"}`}>
        {by ? `Hazırlayan: ${by} · ` : ""}
        {new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })}
      </p>

      <ReportBlocks layout={layout} setLayout={setLayout} editing={editing} blocks={blocks} shared={shared} suggest={(d.summary?.actions.length ? d.summary.actions.map((a) => a.action) : r.actions.map((a) => a.title)).slice(0, 5)} />
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div>
      <p className="text-xs text-sub">{label}</p>
      <p className="text-2xl font-semibold tabular-nums text-ink">{value}</p>
      {hint && <p className="text-xs text-sub">{hint}</p>}
    </div>
  );
}

function Terms({ title, items, negative }: { title: string; items: GeoReport["perception"]["positives"]; negative?: boolean }) {
  return (
    <div>
      <p className="text-xs font-medium text-sub">{title}</p>
      {items.length ? (
        <ul className="mt-1.5 space-y-2">
          {items.map((t) => (
            <li key={t.term} className="text-sm">
              <span className={negative ? "font-medium text-danger-ink" : "font-medium text-ink"}>{t.term}</span> <span className="text-sub">%{t.score}</span>
              {t.example && <p className="text-xs text-sub">“{t.example}”</p>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1.5 text-sm text-sub">{negative ? "En az 2 cevapta tekrar eden olumsuz ifade yok." : "Markana özgü tekrar eden ifade yok."}</p>
      )}
    </div>
  );
}

const fmt = (iso: string) => new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "short" });

function Changes({ diff, prevAt }: { diff: RunDiff; prevAt: string }) {
  const delta = Math.round((diff.visibilityAfter - diff.visibilityBefore) * 100);
  const none = !diff.gained.length && !diff.lost.length;
  if (!diff.compared) return null; // ortak soru yoksa kıyas yok; göstergelerdeki değişim yeterli
  return (
    <Card>
      <CardHeader
        title={`${fmt(prevAt)} testine göre ne değişti?`}
        subtitle={`İki testte de sorulan ${diff.compared} soru × motor karşılaştırıldı; yeni eklenen ya da çıkarılan sorular sayılmadı. AI cevapları testten teste oynar: tek cevaplık değişim eğilim değildir.`}
      />
      {(
        <>
          <p className="mt-3 text-sm text-ink">
            Görünürlük {pct(diff.visibilityBefore)} → <b>{pct(diff.visibilityAfter)}</b>{" "}
            <span className={delta > 0 ? "text-seo-ink" : delta < 0 ? "text-danger-ink" : "text-sub"}>({delta > 0 ? "+" : ""}{delta} puan)</span>
            {none && " · hiçbir cevapta durum değişmedi."}
          </p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {[
              { title: `Kazanılan (${diff.gained.length})`, items: diff.gained.map((g) => ({ ...g, extra: "" })), cls: "text-seo-ink" },
              { title: `Kaybedilen (${diff.lost.length})`, items: diff.lost.map((l) => ({ ...l, extra: l.rivals.length ? `şimdi: ${l.rivals.join(", ")}` : "" })), cls: "text-danger-ink" },
            ].map((col) => (
              <div key={col.title}>
                <p className={`text-xs font-medium ${col.cls}`}>{col.title}</p>
                <ul className="mt-1.5 space-y-1.5">
                  {col.items.slice(0, 8).map((x, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <span className="mt-0.5"><EngineDot engine={x.engine} size={16} /></span>
                      <span>
                        <span className="text-ink">{x.prompt}</span>
                        <span className="block text-xs text-sub">{ENGINE_META[x.engine]?.name ?? x.engine}: {STATUS[x.from].label} → {STATUS[x.to].label}{x.extra ? ` · ${x.extra}` : ""}</span>
                      </span>
                    </li>
                  ))}
                  {!col.items.length && <li className="text-sm text-sub">Yok</li>}
                  {col.items.length > 8 && <li className="text-xs text-sub">+{col.items.length - 8} daha</li>}
                </ul>
              </div>
            ))}
          </div>
          {diff.rivals.length > 0 && (
            <p className="mt-3 text-sm text-sub">
              Rakipler: {diff.rivals.slice(0, 5).map((x) => `${x.name} ${x.before}→${x.after}`).join(" · ")} cevap
            </p>
          )}
          {diff.newSources.length > 0 && <p className="mt-1 text-sm text-sub">AI'ın bu kez baktığı yeni kaynaklar: {diff.newSources.slice(0, 6).join(", ")}</p>}
        </>
      )}
    </Card>
  );
}
