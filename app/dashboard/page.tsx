import Link from "next/link";
import ToolDirectory from "@/components/ToolDirectory";
import { inProject } from "@/lib/on-site";
import { notableDrop, promptAlerts, PRIORITY_TAG, rivalOvertakes } from "@/lib/geo-diff";
import { loadReportData } from "@/lib/geo-report-data";
import { summaryKey, type GeoSummary } from "@/lib/geo-summary-write";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import {
  getClient,
  getClientSettings,
  getDashboardSummary,
  listBrandMonitors,
  listCampaigns,
  listClients,
  listCmsConnections,
  listContentDrafts,
  getGeoOpportunities,
  listAlerts,
  listGeoBrands,
  listGeoRunsForOverview,
  listMonitorSchedules,
  getLatestAuditForHost,
  listRankKeywords,
} from "@/lib/db";
import OverviewPanel from "@/components/OverviewPanel";
import UsageMeter from "@/components/UsageMeter";
import DashboardActivityChart from "@/components/DashboardActivityChart";
import { Card, CardHeader, StatCard } from "@/components/ui";
import { ENGINE_META, ScoreRing } from "@/components/tool/MonitorBits";
import { publishLabel } from "@/lib/publish-state";
import SearchLayersCard from "@/components/SearchLayersCard";
import { pillarScores } from "@/lib/audit-insights";

export const metadata = {
  title: "Genel Bakış — Epicsem",
  description: "Aktif projenin özeti: kurulum adımları, AI görünürlüğü, son yazılar ve Autoblog.",
};

const norm = (d: string) => d.toLowerCase().replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/.*$/, "");
const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "short" }) : "—");
const FREQ: Record<string, string> = { daily: "Her gün", weekly: "Haftalık", biweekly: "2 haftada bir", monthly: "Aylık" };

const btnPrimary = "inline-flex h-8 items-center gap-1.5 rounded-[10px] bg-accent px-3 text-sm font-medium text-white hover:opacity-90";
const btnSecondary =
  "inline-flex h-8 items-center gap-1.5 rounded-[10px] bg-panel px-3 text-sm font-medium text-ink shadow-[inset_0_0_0_1px_#D5D7DA,0_1px_2px_rgba(13,18,28,0.05)] hover:bg-muted";

/** Genel Bakış — Arvow "Overview" düzeni: başlarken listesi, metrikler, son yazılar, Autoblog, AI görünürlüğü. */
export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ brand?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { brand } = await searchParams;

  const pid = Number((await cookies()).get("epicsem_project")?.value);
  const proj = (pid ? await getClient(user.id, pid) : null) ?? (await listClients(user.id))[0] ?? null;
  // Hiç projesi olmayan yeni kullanıcı doğrudan kurulum sihirbazına.
  if (!proj) redirect("/onboarding");
  const domain = proj ? norm(proj.domain) : null;

  const [summary, geoBrands, drafts, campaigns, monitors, schedules, cms, settings] = await Promise.all([
    getDashboardSummary(user.id),
    listGeoBrands(user.id),
    listContentDrafts(user.id, 200),
    listCampaigns(user.id),
    listBrandMonitors(user.id),
    listMonitorSchedules(user.id),
    listCmsConnections(user.id).catch(() => []),
    proj ? getClientSettings(user.id, proj.id) : Promise.resolve({} as Record<string, string>),
  ]);

  // Aktif projeye ait veriler (başka markaya düşmez).
  // Sitesi boş eski yazılar yalnızca tek proje varken sayılır; birden çok projede karışmasın.
  const singleProject = (await listClients(user.id)).length <= 1;
  // Proje yoksa başka markanın verisi gösterilmez; ekran "proje oluştur" adımından başlar.
  const projDrafts = domain ? drafts.filter((d) => d.site === domain || (!d.site && singleProject)) : [];
  const projCampaigns = domain ? campaigns.filter((c) => norm(c.brandDomain) === domain) : [];
  const monitor = domain ? monitors.find((m) => norm(m.brandDomain) === domain) ?? null : null;
  const schedule = monitor ? schedules.find((s) => norm(s.brandDomain) === norm(monitor.brandDomain)) ?? null : null;
  const selectedBrand = brand ? geoBrands.find((b) => b.brandDomain === brand) : domain ? geoBrands.find((b) => b.brandDomain === domain) : undefined;
  // Birbirinden bağımsız okumalar paralel; izlenen markaların raporu bir kez yüklenir (aktif proje de onların içinde).
  const reportOf = new Map<string, ReturnType<typeof loadReportData>>();
  const loadReport = (d: string) => {
    if (!reportOf.has(d)) reportOf.set(d, loadReportData(user.id, d).catch(() => null));
    return reportOf.get(d)!;
  };
  const [overviewRuns, audit, alerts, report, rankKws] = await Promise.all([
    selectedBrand ? listGeoRunsForOverview(user.id, selectedBrand.brandDomain, 90) : Promise.resolve([]),
    // 5 katman: son denetimin sütunları + son gerçek (demo olmayan) GEO testindeki görünürlük.
    domain ? getLatestAuditForHost(user.id, domain).catch(() => null) : Promise.resolve(null),
    listAlerts(user.id).catch(() => []),
    // Son testin bir öncekine göre farkı + AI özetinin başlığı (otomatik haftalık testten sonra hazır yazılır).
    monitor ? loadReport(monitor.brandDomain) : Promise.resolve(null),
    listRankKeywords(user.id).catch(() => []),
  ]);
  // Sayfa İzleme uyarıları yalnızca bu projenin sayfalarından (tıklayınca açılan liste de öyle).
  const projAlerts = alerts.filter((x) => inProject(x, domain)).length;
  const lastReal = [...overviewRuns].reverse().find((r) => !r.demoMode);
  // Soru uyarıları: son test bir öncekine göre; "Öncelikli" etiketli sorularda küçük kayıp da sayılır.
  const priority = new Set(Object.entries((settings as { promptTags?: Record<string, string[]> }).promptTags ?? {}).filter(([, t]) => t.includes(PRIORITY_TAG)).map(([q]) => q));
  const qAlerts = report?.diff && !report.demo ? promptAlerts(report.diff, priority) : [];
  const overtakes = report?.diff && !report.demo ? rivalOvertakes(report.diff) : [];
  // İzlenen bütün markalarda belirgin görünürlük düşüşü (son test bir öncekine göre).
  const [dropsAll, weekly] = await Promise.all([
    Promise.all(
      schedules.filter((x) => x.active).map(async (x) => {
        const r = await loadReport(x.brandDomain);
        const drop = r?.diff && !r.demo ? notableDrop(r.diff) : null;
        return drop && r ? { domain: r.domain, brand: r.brand, at: r.createdAt, ...drop } : null;
      })
    ),
    report ? getGeoOpportunities<GeoSummary>(user.id, report.domain, summaryKey(report.createdAt)).catch(() => null) : Promise.resolve(null),
  ]);
  const drops = dropsAll.filter((x) => x !== null);
  const ownVis = lastReal?.summaries.find((s) => norm(s.domain) === domain)?.visibility ?? null;

  const settingsFilled = ["description", "audience", "products"].filter((k) => String((settings as Record<string, unknown>)[k] ?? "").trim()).length >= 2;
  const steps = [
    { done: !!proj, title: "Proje oluştur", body: "Siteni ve rakiplerini ekle.", href: "/project", cta: "Proje ekle" },
    { done: !!audit, title: "Site denetimini çalıştır", body: "Teknik SEO ve AI hazırlık sorunlarını öncelik sırasıyla gör.", href: "/audit", cta: "Denetle" },
    { done: rankKws.some((k) => norm(k.domain) === domain), title: "Google sıra takibine kelime ekle", body: "Müşterinin arayacağı kelimelerde sıranı her gün ölç.", href: "/rankings", cta: "Kelime ekle" },
    { done: settingsFilled, title: "Markanı tanıt", body: "Ton, hedef kitle ve ürünler — AI bunlarla yazar.", href: "/project", cta: "Ayarları doldur" },
    { done: !!monitor, title: "İlk GEO testini çalıştır", body: "ChatGPT, Gemini, Claude ve Google AI Overviews'ta görünüyor musun?", href: "/geo", cta: "Testi başlat", next: { href: "/geo/rapor", cta: "Raporu aç" } },
    { done: !!schedule?.active, title: "Monitörü otomatiğe al", body: "Görünürlüğü her hafta kendiliğinden ölç. Her test soru × motor kadar AI sorgusu harcar.", href: "/geo", cta: "İzlemeyi aç" },
    { done: projDrafts.length > 0, title: "İlk yazını yaz", body: "Anahtar kelimeden konuya, plandan yazıya.", href: "/editor", cta: "Yazı yaz" },
    { done: projCampaigns.length > 0, title: "Autoblog kur", body: "Yazılar düzenli olarak kendiliğinden üretilsin.", href: "/campaigns", cta: "Autoblog kur" },
    { done: cms.length > 0, title: "Siteni bağla", body: "WordPress ya da Shopify'a tek tıkla yayınla.", href: "/content", cta: "Bağla" },
  ];
  const doneCount = steps.filter((s) => s.done).length;

  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();
  const writtenThisMonth = projDrafts.filter((d) => new Date(d.createdAt).getTime() >= monthStart).length;
  const published = projDrafts.filter((d) => publishLabel(d).key === "published").length;
  const scheduled = projDrafts.filter((d) => publishLabel(d).key === "scheduled").length;
  const activeCampaigns = projCampaigns.filter((c) => c.status === "active").length;
  const nextRun = projCampaigns
    .filter((c) => c.status === "active" && c.nextRunAt)
    .map((c) => c.nextRunAt as string)
    .sort()[0];

  return (
    <div className="space-y-6">
      {/* Başlık */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-sub">
            {proj && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`https://www.google.com/s2/favicons?domain=${domain}&sz=32`} alt="" className="h-4 w-4 rounded" />
                <span>{domain}</span>
              </>
            )}
          </div>
          <h1 className="mt-1 text-2xl font-medium leading-8 text-ink">{proj ? `${proj.name} · Genel bakış` : "Genel bakış"}</h1>
        </div>
        <div className="flex gap-2">
          <Link href="/geo" className={btnSecondary}>
            GEO testi
          </Link>
          <Link href="/editor" className={btnPrimary}>
            <span className="text-base leading-none">+</span> Yeni yazı
          </Link>
        </div>
      </div>

      {/* Başlarken */}
      {doneCount < steps.length && (
        <Card padded={false}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
            <div>
              <h2 className="text-base font-medium">Başlarken</h2>
              <p className="text-sm text-sub">Epicsem&apos;den tam verim almak için {steps.length} adım.</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-2 w-40 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
              </div>
              <span className="text-sm tabular-nums text-sub">
                {doneCount}/{steps.length}
              </span>
            </div>
          </div>
          <ul className="divide-y divide-border">
            {steps.map((s, i) => (
              <li key={i} className="flex items-center gap-3 px-6 py-3">
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs ${s.done ? "bg-seo-ink text-white" : "border border-[#D5D7DA] text-sub"}`}>
                  {s.done ? "✓" : i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className={`text-sm font-medium ${s.done ? "text-sub line-through decoration-sub/40" : "text-ink"}`}>{s.title}</div>
                  {!s.done && <div className="text-xs text-sub">{s.body}</div>}
                </div>
                {!s.done ? (
                  <Link href={s.href} className={btnSecondary}>
                    {s.cta}
                  </Link>
                ) : (
                  s.next && (
                    <Link href={s.next.href} className="text-sm font-medium text-accent hover:underline">
                      {s.next.cta} →
                    </Link>
                  )
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {projAlerts > 0 && (
        <Link href="/monitor" className="flex items-center justify-between gap-4 rounded-2xl border border-danger/30 bg-danger/5 px-5 py-3 text-sm hover:bg-danger/10">
          <span>
            <span className="font-medium text-danger-ink">{projAlerts} bekleyen uyarı</span>
            <span className="text-sub"> — izlenen sayfalarda kritik değişiklik var (noindex, başlık, içerik ya da AI bot engeli)</span>
          </span>
          <span className="font-medium text-danger-ink">Detaylar →</span>
        </Link>
      )}

      {drops.map((x) => (
        <Link key={x.domain} href={norm(x.domain) === domain ? "/geo/rapor" : "/geo"} className="flex items-center justify-between gap-4 rounded-2xl border border-danger/30 bg-danger/5 px-5 py-3 text-sm hover:bg-danger/10">
          <span>
            <span className="font-medium text-danger-ink">
              {x.brand}: AI görünürlüğü {x.points} puan düştü
            </span>
            <span className="text-sub">
              {" "}
              — {fmtDate(x.at)} testinde {x.dropped} cevapta artık anılmıyor{x.engine ? `, en çok ${ENGINE_META[x.engine]?.name ?? x.engine} tarafında` : ""}
            </span>
          </span>
          <span className="whitespace-nowrap font-medium text-danger-ink">Neden düştü →</span>
        </Link>
      ))}

      {overtakes.length > 0 && report?.diff && (
        <Card>
          <CardHeader
            title={overtakes.length === 1 ? `${overtakes[0].name} seni geçti` : `${overtakes.length} rakip seni geçti`}
            subtitle={`${fmtDate(report.prevAt ?? null)} testine göre, aynı ${report.diff.compared} cevapta kaç kez anıldığınız.`}
            action={<Link href="/geo/rapor" className="text-sm font-medium text-accent hover:underline">Ne yapmalı →</Link>}
          />
          <ul className="mt-3 space-y-1.5 text-sm">
            {overtakes.slice(0, 3).map((o) => (
              <li key={o.name} className="text-ink">
                <span className="font-medium">{o.name}</span>: {o.before} → <b className="text-danger-ink">{o.after}</b> cevap · sen: {o.ownBefore} → {o.ownAfter}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {qAlerts.length > 0 && (
        <Card>
          <CardHeader
            title={`${qAlerts.length} soruda kayıp var`}
            subtitle={`${fmtDate(report?.prevAt ?? null)} testine göre. "${PRIORITY_TAG}" etiketli sorularda tek motordaki kayıp da gösterilir (etiketler: GEO → Promptlar).`}
            action={<Link href="/geo/rapor" className="text-sm font-medium text-accent hover:underline">Ne yapmalı →</Link>}
          />
          <ul className="mt-3 space-y-2 text-sm">
            {qAlerts.slice(0, 5).map((a) => (
              <li key={a.prompt}>
                <span className="text-ink">{a.priority && <span className="mr-1.5 rounded bg-accent/10 px-1.5 py-0.5 text-xs font-medium text-accent">{PRIORITY_TAG}</span>}{a.prompt}</span>
                <span className="block text-xs text-sub">
                  {a.kind === "kayboldu" ? "Artık anılmıyorsun" : "İlk sıradaydın, rakip öne geçti"}: {a.engines.map((e) => ENGINE_META[e]?.name ?? e).join(", ")}
                  {a.rivals.length ? ` · şimdi: ${a.rivals.slice(0, 3).join(", ")}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Metrikler */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="AI görünürlüğü"
          value={monitor?.visibility != null ? `%${Math.round(monitor.visibility * 100)}` : "—"}
          hint={monitor ? `${monitor.prompts} prompt · ${monitor.engines} motor` : "Henüz test yok"}
          icon={<ScoreRing value={monitor?.visibility != null ? monitor.visibility * 100 : null} size={22} stroke={2.5} />}
        />
        <StatCard label="Bu ay yazılan" value={writtenThisMonth} hint={`Toplam ${projDrafts.length} yazı`} />
        <StatCard label="Yayınlanan" value={published} hint={scheduled ? `${scheduled} zamanlandı` : cms.length ? `${cms.length} site bağlı` : "Site bağlı değil"} />
        <StatCard label="Autoblog" value={activeCampaigns ? `${activeCampaigns} aktif` : "Kapalı"} hint={nextRun ? `Sıradaki: ${fmtDate(nextRun)}` : "Planlı yazı yok"} />
      </div>

      {domain && <SearchLayersCard pillars={audit ? pillarScores(audit.result).pillars : null} geoVisibility={ownVis} siteUrl={`https://${domain}`} />}

      {/* Son yazılar + Autoblog */}
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card padded={false} className="overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4">
            <h2 className="text-base font-medium">Son yazılar</h2>
            <Link href="/editor" className="text-sm font-medium text-accent hover:underline">
              Tümü →
            </Link>
          </div>
          {projDrafts.length === 0 ? (
            <div className="border-t border-border px-6 py-10 text-center">
              <p className="text-sm font-medium">Henüz yazı yok</p>
              <p className="mt-1 text-sm text-sub">Bir anahtar kelime yaz, gerisini editör halletsin.</p>
              <Link href="/editor" className={`${btnPrimary} mt-4`}>
                İlk yazıyı yaz →
              </Link>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-border bg-[#fafafa] text-left text-xs text-sub">
                  <th className="px-6 py-2.5 font-medium">Başlık</th>
                  <th className="hidden py-2.5 pr-4 font-medium sm:table-cell">Durum</th>
                  <th className="py-2.5 pr-6 text-right font-medium">Tarih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {projDrafts.slice(0, 6).map((d) => (
                  <tr key={d.id} className="hover:bg-muted/40">
                    <td className="max-w-0 px-6 py-3">
                      <Link href={`/editor?draftId=${d.id}`} className="block truncate font-medium text-ink hover:text-accent">
                        {d.article.title || "Başlıksız"}
                      </Link>
                      {d.sourceUrl.startsWith("keyword:") && <div className="truncate text-xs text-sub">{d.sourceUrl.slice(8)}</div>}
                    </td>
                    <td className="hidden py-3 pr-4 sm:table-cell">
                      {(() => {
                        const st = publishLabel(d);
                        return (
                          <span title={st.hint} className={`whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${st.cls}`}>
                            {st.label}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="whitespace-nowrap py-3 pr-6 text-right tabular-nums text-sub">{fmtDate(d.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Autoblog"
              action={
                <Link href="/campaigns" className="text-sm font-medium text-accent hover:underline">
                  Yönet →
                </Link>
              }
            />
            {projCampaigns.length === 0 ? (
              <div className="mt-3 text-sm text-sub">
                Autoblog kapalı. Anahtar kelime ya da RSS kaynağından düzenli yazı üret.
                <div>
                  <Link href="/campaigns" className={`${btnSecondary} mt-3`}>
                    Autoblog kur
                  </Link>
                </div>
              </div>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {projCampaigns.slice(0, 4).map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{FREQ[c.frequency] ?? c.frequency} · {c.postsPerRun} yazı</span>
                      <span className="block text-xs text-sub">Sıradaki: {fmtDate(c.nextRunAt)}</span>
                    </span>
                    <span className={`shrink-0 rounded-md border px-2 py-0.5 text-xs font-medium ${c.status === "active" ? "border-seo/30 bg-seo/10 text-seo-ink" : "border-border bg-muted text-sub"}`}>
                      {c.status === "active" ? "Aktif" : "Duraklatıldı"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Marka monitörü"
              action={
                monitor && (
                  <Link href="/geo" className="text-sm font-medium text-accent hover:underline">
                    Aç →
                  </Link>
                )
              }
            />
            {monitor ? (
              <div className="mt-3 flex items-center gap-4">
                <ScoreRing value={monitor.visibility == null ? null : monitor.visibility * 100} size={52} stroke={4} />
                <div className="text-sm">
                  <div className="font-medium">{monitor.brandName}</div>
                  <div className="text-xs text-sub">
                    Son test {fmtDate(monitor.lastRunAt)} · {schedule?.active ? `${schedule.intervalDays} günde bir otomatik` : "elle çalışıyor"}
                  </div>
                  {monitor.sentiment != null && <div className="text-xs text-sub">Duygu puanı {Math.round(monitor.sentiment)}/100</div>}
                </div>
              </div>
            ) : (
              <div className="mt-3 text-sm text-sub">
                Markan AI cevaplarında hiç test edilmedi.
                <div>
                  <Link href="/geo" className={`${btnSecondary} mt-3`}>
                    GEO testi çalıştır
                  </Link>
                </div>
              </div>
            )}
            {monitor && !!report?.diff?.compared && (
              <div className="mt-3 border-t border-border pt-3 text-sm">
                <div>
                  {fmtDate(report.prevAt)} testine göre görünürlük %{Math.round(report.diff.visibilityBefore * 100)} → <b>%{Math.round(report.diff.visibilityAfter * 100)}</b>
                  <span className="text-sub"> · {report.diff.gained.length} kazanılan, {report.diff.lost.length} kaybedilen cevap</span>
                </div>
                {weekly && <p className="mt-1 text-sub">{weekly.urgentAction ?? weekly.headline}</p>}
                <Link href="/geo/rapor" className="mt-1 inline-block font-medium text-accent hover:underline">
                  Ne değişti, ne yapmalı →
                </Link>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* AI görünürlüğü detayı */}
      {selectedBrand && (
        <section className="space-y-3">
          <h2 className="text-base font-medium">AI görünürlüğü</h2>
          <OverviewPanel brands={geoBrands} selectedDomain={selectedBrand.brandDomain} runs={overviewRuns} />
        </section>
      )}

      {/* Aktivite + kullanım */}
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader title="İçerik aktivitesi" subtitle="Son 14 gün — üretilen ve yayınlanan yazılar (tüm projeler)" />
          <div className="mt-3">
            <DashboardActivityChart data={summary.activity} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Bu ayki kullanım" />
          <div className="mt-3 space-y-2">
            <UsageMeter metric="engineQueries" />
            <UsageMeter metric="contentGenerations" />
            <UsageMeter metric="promptSuggestions" />
          </div>
        </Card>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-medium">Tüm araçlar</h2>
        <ToolDirectory skip={["Yönetim"]} />
      </section>
    </div>
  );
}
