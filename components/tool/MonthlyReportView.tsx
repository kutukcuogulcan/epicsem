"use client";

import { ShareButton } from "@/components/tool/ShareButton";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { GeoReport } from "@/lib/geo-report";
import type { MonthlyReport } from "@/lib/monthly-report";
import type { GeoSummary } from "@/lib/geo-summary";
import type { AiTrafficState } from "@/lib/ai-traffic-load";
import type { MonthlyGoogle } from "@/lib/monthly-data";
import type { MapReportRow } from "@/lib/map-grid";
import { BTN1, BTN2, INPUT, Card, CardHeader, EmptyBlock, ErrorBlock, PageHeader, PageSkeleton } from "@/components/ui";
import { useAgencyName } from "@/lib/use-agency-name";
import { AgencyField, ReportBlocks } from "@/components/tool/ReportBuilder";
import { monthlyMarkdown } from "@/lib/monthly-md";
import { EngineTable, KpiCards, Quotes, SourceMix, SovTable, TopSources, testLabel } from "@/components/tool/ReportCharts";
import { MONTHLY_BLOCKS, MONTHLY_TEMPLATES, sanitizeLayout, type MonthlyBlockId, type ReportLayout } from "@/lib/report-layout";
import type { ReportExtras } from "@/lib/report-extras";

const pct = (x: number) => `%${Math.round(x * 100)}`;
const day = (iso: string) => new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
const STATUS: Record<string, string> = { doing: "Yapılıyor", open: "Sırada" };

interface Data {
  sharedUntil?: string;
  agency?: string | null;
  frozenAt?: string | null;
  brand?: string;
  domain?: string;
  days?: number;
  monthly?: MonthlyReport;
  latest?: { report: GeoReport; createdAt: string; demo: boolean; missingEngines?: string[] };
  summary?: GeoSummary | null;
  extras?: ReportExtras;
  layout?: unknown;
  newBlocks?: MonthlyBlockId[];
  aiTraffic?: AiTrafficState;
  google?: MonthlyGoogle | null;
  maps?: MapReportRow[];
}

/** Aylık müşteri raporu: bloklar (puan, göstergeler, sonuçlar, yapılanlar, sıradakiler, kaynak türleri, notlar) düzenlenebilir — tarayıcıdan PDF olarak kaydedilir. */
export function MonthlyReportView({ shareToken }: { shareToken?: string }) {
  const shared = !!shareToken;
  const [days, setDays] = useState(30);
  const [d, setD] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [agency, setAgency] = useAgencyName();
  // Dönem değişince yeniden yüklenir; düzen yalnız ilk yüklemede alınır (düzenlenmekte olan değişiklikler kaybolmasın).
  const [layout, setLayout] = useState<ReportLayout | null>(null);
  const [editing, setEditing] = useState(false);
  const [fresh, setFresh] = useState<MonthlyBlockId[]>([]);
  // Yeni bölüm bildirimi: "Ekle" düzene ekleyip kaydeder, "Gerek yok" mevcut düzeni kaydeder; ikisi de bilinen blokları günceller, bildirim bir daha çıkmaz.
  async function answerFresh(add: boolean) {
    const next = add ? [...(layout ?? MONTHLY_TEMPLATES.tam.layout), ...fresh.map((id) => ({ id }))] : (layout ?? MONTHLY_TEMPLATES.tam.layout);
    setLayout(next);
    setFresh([]);
    await fetch("/api/geo/report", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ layout: next, kind: "aylik" }) }).catch(() => null);
  }

  const load = () => {
    setErr(null);
    fetch(shared ? `/api/share/${encodeURIComponent(shareToken!)}?days=${days}` : `/api/geo/monthly?days=${days}`)
      .then(async (r) => {
        if (!shared && r.status === 401) return void (window.location.href = "/login?next=/geo/aylik");
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Rapor alınamadı");
        setD(j);
        setLayout((l) => l ?? sanitizeLayout(j.layout, "aylik"));
        if (!shared) setFresh(j.newBlocks ?? []);
      })
      .catch((e) => setErr(e.message));
  };
  useEffect(load, [days]); // eslint-disable-line react-hooks/exhaustive-deps

  if (err) return <ErrorBlock message={err} onRetry={load} />;
  if (!d) return <PageSkeleton />;
  const m = d.monthly;
  const r = d.latest?.report;
  if (!m || !r)
    return <EmptyBlock title="Henüz GEO testi yok" description="Aylık rapor, dönem içindeki AI görünürlük testlerinden hazırlanır." action={shared ? undefined : <Link href="/geo" className={BTN1}>GEO testi yap</Link>} />;
  const change = m.start && m.end ? Math.round((m.end.visibility - m.start.visibility) * 100) : null;
  const max = Math.max(...m.tests.map((t) => t.visibility), 0.01);
  const by = (shared ? d.agency : agency)?.trim();
  const lay = layout ?? MONTHLY_TEMPLATES.tam.layout;

  const blocks: Record<MonthlyBlockId, React.ReactNode> = {
    gostergeler: d.extras?.kpi && (
      <div className="space-y-2">
        <KpiCards extras={d.extras} />
        {d.extras.prevKpi && <p className="text-xs text-sub">Son test, bir önceki teste göre (puan). Pay: markanın tüm marka anılmaları içindeki payı; ortalama sıra düşük daha iyi.</p>}
      </div>
    ),
    kaynakturu: d.extras && <SourceMix mix={d.extras.sourceMix} />,
    siteler: <TopSources rows={d.extras?.topSources} />,
    aitrafik: (() => {
      const t = d.aiTraffic;
      if (!t) return null;
      const title = "AI asistanlarından gelen ziyaret";
      if (t.status !== "ok") {
        if (shared) return null; // müşteri linkinde eksik bağlantı notu gösterilmez
        const note =
          t.status === "no-sa" ? "[NEEDS: GA4 servis hesabı] Sistem yöneticisi sunucuya GOOGLE_SERVICE_ACCOUNT_JSON eklediğinde bu bölüm dolar."
          : t.status === "not-connected" ? <>[NEEDS: GA4 bağlantısı] <Link href="/integrations" className="text-accent hover:underline">Entegrasyonlar</Link> sayfasından bu sitenin GA4 mülkünü bağla.</>
          : t.status === "other-site" ? `Bağlı GA4 mülkü bu projenin sitesine ait görünmüyor${t.hosts.length ? ` (en çok trafik: ${t.hosts.join(", ")})` : ""}. Başka müşterinin verisi rapora girmesin diye gösterilmiyor.`
          : `GA4 okunamadı: ${t.error}`;
        return (
          <Card>
            <CardHeader title={title} subtitle="Bu not yalnızca sende görünür; müşteri linkinde bölüm gizlenir." />
            <p className="text-sm text-sub">{note}</p>
          </Card>
        );
      }
      const a = t.report;
      return (
        <Card>
          <CardHeader title={title} subtitle={`ChatGPT, Gemini, Perplexity gibi asistanlardan siteye gelen oturumlar (GA4, son ${d.days ?? 30} gün).`} />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Stat label="AI ziyareti" value={a.sessions.toLocaleString("tr-TR")} />
            <Stat label="Sitedeki payı" value={a.share == null ? "—" : `%${(a.share * 100).toLocaleString("tr-TR", { maximumFractionDigits: 1 })}`} hint="tüm oturumlar içinde" />
            <Stat label="Dönüşüm" value={a.keyEvents.toLocaleString("tr-TR")} hint="GA4 anahtar etkinlikleri" />
            <Stat label="En çok getiren" value={a.engines[0]?.name ?? "—"} hint={a.engines[0] ? `${a.engines[0].sessions.toLocaleString("tr-TR")} ziyaret` : undefined} />
          </div>
          {a.pages.length > 0 && (
            <ul className="mt-4 divide-y divide-border text-sm">
              {a.pages.slice(0, 5).map((p) => (
                <li key={p.page} className="flex justify-between gap-3 py-1.5">
                  <span className="truncate text-ink">{p.page}</span>
                  <span className="shrink-0 text-xs text-sub">{p.sessions.toLocaleString("tr-TR")} ziyaret · {p.engines.join(", ")}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      );
    })(),
    google: (() => {
      const g = d.google;
      const title = "Google sıraları ve rakipler";
      if (!g) {
        if (shared) return null; // müşteri linkinde eksik veri notu gösterilmez
        return (
          <Card>
            <CardHeader title={title} subtitle="Bu not yalnızca sende görünür; müşteri linkinde bölüm gizlenir." />
            <p className="text-sm text-sub">[NEEDS: Sıra Takibi verisi] <Link href="/rankings" className="text-accent hover:underline">Sıra Takibi</Link>&apos;ne bu sitenin kelimelerini ekle; ilk Google kontrolünden sonra bu bölüm dolar.</p>
          </Card>
        );
      }
      return (
        <Card>
          <CardHeader title={title} subtitle={`Takip edilen ${g.keywords} kelimede son Google kontrolü${g.checkedAt ? ` (${day(g.checkedAt)})` : ""}. Tıklama payı sıraya göre tahmindir, gerçek trafik değildir.`} />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[30rem] text-sm">
              <thead className="text-left text-xs text-sub"><tr><th className="py-1.5 font-medium">Site</th><th className="text-right font-medium">İlk 3</th><th className="text-right font-medium">İlk 10</th><th className="text-right font-medium">Ort. sıra</th><th className="text-right font-medium">Tahmini tıklama payı</th>{g.change && <th className="text-right font-medium">Değişim</th>}</tr></thead>
              <tbody>
                {g.domains.map((x, i) => (
                  <tr key={x.domain} className="border-t border-border">
                    <td className="py-2 font-medium text-ink">{x.name}{x.own ? " (siz)" : ""}</td>
                    <td className="text-right tabular-nums">{x.top3}</td>
                    <td className="text-right tabular-nums">{x.top10}/{g.keywords}</td>
                    <td className="text-right tabular-nums">{x.avgPosition != null ? x.avgPosition.toLocaleString("tr-TR", { maximumFractionDigits: 1 }) : "—"}</td>
                    <td className="text-right tabular-nums">{pct(x.share)}</td>
                    {g.change && <ChangeCell c={g.change.domains[i]} />}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {g.change && <p className="mt-2 text-xs text-sub">Değişim: {day(g.change.from)} tarihinden beri, iki tarihte de ölçülen {g.change.keywords} kelimede ilk 10&apos;daki kelime farkı ve ortalama sıra farkı (eksi daha iyi).</p>}
          {g.behind.length > 0 && (
            <>
              <div className="mt-4 text-xs font-medium text-sub">Rakibin önde olduğu kelimeler</div>
              <ul className="mt-1 divide-y divide-border text-sm">
                {g.behind.map((b) => (
                  <li key={b.keyword} className="flex justify-between gap-3 py-1.5">
                    <span className="truncate text-ink">{b.keyword}</span>
                    <span className="shrink-0 text-xs text-sub">{b.rival} {b.rivalPosition}. · siz {b.me ? `${b.me}.` : "ilk 10'da değil"}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      );
    })(),
    harita: (() => {
      const rows = d.maps ?? [];
      const title = "Google Haritalar sıraları";
      if (!rows.length) {
        if (shared) return null;
        return (
          <Card>
            <CardHeader title={title} subtitle="Bu not yalnızca sende görünür; müşteri linkinde bölüm gizlenir." />
            <p className="text-sm text-sub">[NEEDS: Harita taraması] Bu dönemde bu proje için harita taraması yok. <Link href="/harita-sira" className="text-accent hover:underline">Harita Sıra Takibi</Link>&apos;nden işletmeyi bu proje seçiliyken tara (haftalık açık kalırsa her ay dolar).</p>
          </Card>
        );
      }
      return (
        <Card>
          <CardHeader title={title} subtitle="İşletmenin çevresindeki noktalardan yapılan Google Haritalar aramalarında kaçıncı çıktığı. Değişim, dönem başındaki taramaya göre ilk 3'teki nokta farkı." />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[30rem] text-sm">
              <thead className="text-left text-xs text-sub"><tr><th className="py-1.5 font-medium">Kelime</th><th className="text-right font-medium">İlk 3</th><th className="text-right font-medium">Görünen</th><th className="text-right font-medium">Ort. sıra</th><th className="text-right font-medium">Değişim</th></tr></thead>
              <tbody>
                {rows.map((x) => (
                  <tr key={`${x.keyword}|${x.place}`} className="border-t border-border">
                    <td className="py-2"><div className="font-medium text-ink">{x.keyword}</div><div className="text-xs text-sub">{x.place} · {x.size}×{x.size}, {x.radiusKm} km · {day(x.at)}</div></td>
                    <td className="text-right tabular-nums">{x.top3}/{x.points}</td>
                    <td className="text-right tabular-nums">{x.found}/{x.points}</td>
                    <td className="text-right tabular-nums">{x.avgRank != null ? x.avgRank.toLocaleString("tr-TR") : "—"}</td>
                    <td className={`text-right tabular-nums ${x.change == null || x.change === 0 ? "text-sub" : x.change > 0 ? "text-seo-ink" : "text-danger-ink"}`}>{x.change == null ? "—" : `${x.change > 0 ? "+" : ""}${x.change}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      );
    })(),
    pay: d.extras?.sov && <SovTable sov={d.extras.sov} />,
    motorlar: <EngineTable byEngine={r?.byEngine} missing={d.latest?.missingEngines} />,
    alinti: <Quotes quotes={r?.quotes} />,
    puan: (
    <Card>
      <CardHeader title="Puan" subtitle="Markanın AI cevaplarında anılma oranı (görünürlük)." />
      <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Dönem başı" value={m.start ? pct(m.start.visibility) : "—"} hint={m.start ? day(m.start.at) : "önceki test yok"} />
        <Stat label="Şimdi" value={m.end ? pct(m.end.visibility) : "—"} hint={m.end ? day(m.end.at) : "bu dönemde test yok"} />
        <Stat label="Değişim" value={change == null ? "—" : `${change > 0 ? "+" : ""}${change} puan`} />
        <Stat label="İlk sırada" value={pct(r.winRate)} hint="son testte, cevapların" />
      </div>
      {m.tests.length > 1 && (
        <div className="mt-4 flex min-h-24 items-end gap-2" role="img" aria-label={`Dönemdeki testlerde görünürlük: ${m.tests.map((t) => `${day(t.at)} ${pct(t.visibility)}`).join(", ")}`}>
          {m.tests.map((t, i) => (
            <div key={t.at} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-xs tabular-nums text-sub">{pct(t.visibility)}</span>
              <div className="w-full max-w-10 rounded-t bg-accent" style={{ height: `${Math.max(4, (t.visibility / max) * 56)}px` }} />
              <span className="text-center text-xs text-sub">{testLabel(m.tests.map((u) => u.at), i)}</span>
            </div>
          ))}
        </div>
      )}
      {r.confidence && r.confidence.level !== "yeterli" && <p className="mt-3 text-sm text-sub">{r.confidence.text}</p>}
    </Card>
    ),
    sonuclar: (
    <Card>
      <CardHeader title="Sonuçlar" subtitle="Son testte nerede kazanılıyor, nerede kaybediliyor." />
      {d.summary?.headline && <p className="mt-3 text-sm text-ink">{d.summary.headline}</p>}
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <List title={`Kazanılan sorular (${r.wonQuestions.length})`} items={r.wonQuestions} cls="text-seo-ink" />
        <List title={`Kaybedilen sorular (${r.lost.length})`} items={r.lost.map((q) => q.question)} cls="text-danger-ink" />
      </div>
    </Card>
    ),
    yapilan: (
    <Card>
      <CardHeader title="Bu dönemde ne yapıldı" subtitle="İş listesinde “yapıldı” işaretlenenler ve yayımlanan yazılar." />
      {!m.done.length && !m.published.length ? (
        <p className="mt-3 text-sm text-sub">Bu dönemde “yapıldı” işaretlenen iş ya da yayımlanan yazı yok. İşleri GEO sayfasındaki öncelikli işler listesinden işaretleyebilirsin.</p>
      ) : (
        <ul className="mt-3 space-y-2 text-sm">
          {m.done.map((x) => (
            <li key={x.title + x.at} className="flex justify-between gap-4">
              <span className="text-ink">{x.title}</span>
              <span className="shrink-0 text-xs text-sub">{day(x.at)}{x.visibilityThen != null ? ` · o gün ${pct(x.visibilityThen)}` : ""}</span>
            </li>
          ))}
          {m.published.map((x) => (
            <li key={x.title + x.at} className="flex justify-between gap-4">
              <span className="text-ink">
                Yazı yayımlandı: {x.url ? <a href={x.url} className="text-accent hover:underline">{x.title}</a> : x.title}
              </span>
              <span className="shrink-0 text-xs text-sub">{day(x.at)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
    ),
    sirada: (
    <Card>
      <CardHeader title="Sırada ne var" subtitle="Açık işler: önce üzerinde çalışılanlar, sonra etkisi yüksek olanlar." />
      {!m.next.length ? (
        <p className="mt-3 text-sm text-sub">Açık iş yok. Son test raporunda AI analistine öncelikli işleri çıkartabilirsin.</p>
      ) : (
        <ol className="mt-3 space-y-3">
          {m.next.map((x, i) => (
            <li key={x.title} className="flex gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">{i + 1}</span>
              <div>
                <p className="text-sm font-medium text-ink">{x.title}</p>
                <p className="text-sm text-sub">{[STATUS[x.status], `etki: ${x.impact}`, x.why].filter(Boolean).join(" · ")}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
    ),
  };


  return (
    <div className={`mx-auto max-w-4xl space-y-5 ${shared ? "shared-view" : ""}`}>
      <PageHeader
        back={shared ? undefined : <span className="flex gap-3 print:hidden"><Link href="/geo" className="hover:text-ink hover:underline">← GEO Görünürlük</Link><Link href="/geo/rapor" className="hover:text-ink hover:underline">Son test raporu</Link></span>}
        title={`${d.brand}: aylık AI görünürlük raporu`}
        description={<>
          {`${day(m.from)} – ${day(m.to)} · dönemdeki ${m.tests.length} test, yapılan işler ve sıradakiler.${d.latest?.demo ? " Demo verisi içerir." : ""}`}
          {/* share-tools: ekranda görünür, PDF'e basılmaz */}
          {shared && d.sharedUntil && <span className="share-tools">{` Paylaşılan salt okunur rapor; link ${new Date(d.sharedUntil).toLocaleDateString("tr-TR")} tarihine kadar geçerli.${d.frozenAt ? ` ${new Date(d.frozenAt).toLocaleDateString("tr-TR")} tarihinde sabitlenmiş sürüm.` : ""}`}</span>}
        </>}
        actions={
          shared ? (
            <div className="share-tools flex flex-wrap gap-2">
              <select value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Dönem" className={`${INPUT.replace("w-full", "")} h-8 w-32`}>
                <option value={30}>Son 30 gün</option>
                <option value={60}>Son 60 gün</option>
                <option value={90}>Son 90 gün</option>
              </select>
              <button className={BTN1} onClick={() => window.print()}>PDF olarak kaydet</button>
            </div>
          ) : (
          <div className="flex flex-wrap gap-2 md:justify-end print:hidden">
            <button type="button" onClick={() => setEditing(!editing)} aria-pressed={editing} className={BTN2}>{editing ? "Düzenlemeyi kapat" : "Raporu düzenle"}</button>
            <ShareButton kind="aylik" />
            <button
              type="button"
              className={BTN2}
              title="Notion, Slack ya da bir AI asistanına yapıştırmak için"
              onClick={() => {
                const md = monthlyMarkdown({ brand: d.brand ?? "", monthly: m, report: r, headline: d.summary?.headline, extras: d.extras, layout: lay, google: d.google, maps: d.maps });
                const a = document.createElement("a");
                a.href = URL.createObjectURL(new Blob([md], { type: "text/markdown;charset=utf-8" }));
                a.download = `${(d.brand ?? "rapor").replace(/[^\p{L}\p{N}]+/gu, "-")}-aylik-ai-gorunurluk-${m.to.slice(0, 10)}.md`;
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
        <AgencyField value={agency} onChange={setAgency}>
          <label className="flex items-center gap-2">
            Dönem
            <select value={days} onChange={(e) => setDays(Number(e.target.value))} className={`${INPUT.replace("w-full", "")} h-8 w-32`}>
              <option value={30}>Son 30 gün</option>
              <option value={60}>Son 60 gün</option>
              <option value={90}>Son 90 gün</option>
            </select>
          </label>
        </AgencyField>
      )}
      <p className={`text-sm text-sub ${shared && d.agency ? "" : "hidden print:block"}`}>
        {by ? `Hazırlayan: ${by} · ` : ""}
        {d.domain} · {new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })}
      </p>

      {!shared && fresh.length > 0 && (
        <div role="status" className="flex flex-wrap items-center gap-2 rounded-xl bg-accent/[0.06] px-4 py-3 text-sm print:hidden">
          <span className="min-w-0 flex-1">
            Rapora yeni bölüm{fresh.length > 1 ? "ler" : ""} geldi: <strong>{fresh.map((id) => MONTHLY_BLOCKS[id]).join(", ")}</strong>. Kayıtlı düzeninde yok.
          </span>
          <button type="button" onClick={() => answerFresh(true)} className={BTN1}>Rapora ekle</button>
          <button type="button" onClick={() => answerFresh(false)} className={BTN2}>Gerek yok</button>
        </div>
      )}
      <ReportBlocks kind="aylik" layout={lay} setLayout={setLayout} editing={editing} blocks={blocks} shared={shared} suggest={m.next.map((x) => x.title).slice(0, 5)} />
    </div>
  );
}

/** İlk 10'daki kelime farkı + ortalama sıra farkı; iyileşme yeşil, kötüleşme kırmızı. */
function ChangeCell({ c }: { c?: { top10: number; avgPosition: number | null } }) {
  if (!c) return <td className="text-right text-sub">—</td>;
  const good = c.top10 > 0 || (c.top10 === 0 && (c.avgPosition ?? 0) < 0);
  const bad = c.top10 < 0 || (c.top10 === 0 && (c.avgPosition ?? 0) > 0);
  const parts = [c.top10 ? `${c.top10 > 0 ? "+" : ""}${c.top10} kelime` : null, c.avgPosition ? `sıra ${c.avgPosition > 0 ? "+" : ""}${c.avgPosition.toLocaleString("tr-TR")}` : null].filter(Boolean);
  return <td className={`text-right text-xs tabular-nums ${good ? "text-seo-ink" : bad ? "text-danger-ink" : "text-sub"}`}>{parts.length ? parts.join(" · ") : "aynı"}</td>;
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

function List({ title, items, cls }: { title: string; items: string[]; cls: string }) {
  return (
    <div>
      <p className={`text-xs font-medium ${cls}`}>{title}</p>
      <ul className="mt-1.5 space-y-1.5 text-sm text-ink">
        {items.slice(0, 6).map((q) => <li key={q}>{q}</li>)}
        {!items.length && <li className="text-sub">Yok</li>}
        {items.length > 6 && <li className="text-sub">+{items.length - 6} soru daha</li>}
      </ul>
    </div>
  );
}
