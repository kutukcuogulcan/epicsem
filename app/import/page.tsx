"use client";

import SiteUrlsCard from "@/components/tool/SiteUrlsCard";
import { useEffect, useRef, useState } from "react";
import type { BulkImportResult } from "@/types";
import ToolPageHeader from "@/components/ToolPageHeader";
import AuditScopeTabs from "@/components/tool/AuditScopeTabs";
import OwnCitationsCard from "@/components/tool/OwnCitationsCard";
import MetaSchemaAltCard from "@/components/tool/MetaSchemaAltCard";
import InternalLinksCard from "@/components/tool/InternalLinksCard";
import MonitorSection from "@/components/tool/MonitorSection";
import SiteAuditReport, { type RunSummary } from "@/components/tool/SiteAuditReport";
import GhostChart from "@/components/tool/GhostChart";
import { useProject } from "@/components/ProjectProvider";
import { ErrorBlock } from "@/components/ui";

const ROWS_SHOWN = 300;

// Seçenekler paketteki sınıra göre süzülür (lib/plans.ts crawlPageLimit).
const PAGE_LIMITS = [25, 50, 100, 250, 500, 1000, 2000];

export default function ImportPage() {
  const [url, setUrl] = useState("");
  const [maxPages, setMaxPages] = useState(25);
  const [pageCap, setPageCap] = useState(25);
  const [progress, setProgress] = useState<{ done: number; max: number } | null>(null);
  const alive = useRef(true);
  const [loading, setLoading] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BulkImportResult | null>(null);
  const [runs, setRuns] = useState<RunSummary[] | null>(null);
  const [currentId, setCurrentId] = useState<number | null>(null);

  async function loadRuns(): Promise<RunSummary[]> {
    try {
      const r = await fetch("/api/import/runs");
      const d = r.ok ? await r.json() : { runs: [] };
      setRuns(d.runs ?? []);
      return d.runs ?? [];
    } catch {
      setRuns([]);
      return [];
    }
  }

  async function loadRun(id: number) {
    setError(null);
    try {
      const res = await fetch(`/api/import/runs?id=${id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Tarama yüklenemedi");
      setResult(data);
      setCurrentId(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bir şeyler ters gitti");
    }
  }

  // Sayfa açılınca son taramanın raporu hemen görünsün (Ahrefs'teki proje panosu gibi).
  // Aktif projenin son taraması gösterilir; proje yoksa en son tarama.
  const { project, ready: projectReady } = useProject();
  useEffect(() => {
    if (!projectReady) return;
    if (project) setUrl(project.domain);
    loadRuns().then((list) => {
      const host = (x: RunSummary) => x.filename.split(" ")[0].replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/.*$/, "");
      const pick = project ? list.find((x) => host(x) === project.domain) : list[0];
      if (pick) loadRun(pick.id);
      else {
        setResult(null);
        setCurrentId(null);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectReady, project?.domain]);

  useEffect(() => {
    if (!loading) return;
    setElapsed(0);
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, [loading]);

  // Paketteki sayfa sınırı; sayfadan ayrılıp dönülünce süren tarama kaldığı yerden izlenir.
  useEffect(() => {
    alive.current = true;
    fetch("/api/import/crawl")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d || !alive.current) return;
        setPageCap(d.limit);
        setMaxPages(d.limit);
        if (d.job?.status === "running") follow(d.job.startedAt);
      })
      .catch(() => undefined);
    return () => {
      alive.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // #ic-linkleme / #meta-sema-alt ile gelindiyse rapor yüklenince kaydır (rapor üstte geç yüklenip bölümü aşağı itiyor).
  useEffect(() => {
    if (result && location.hash) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
  }, [result]);

  /** Tarama sunucuda arka planda sürer; bitene kadar 2 sn'de bir durumuna bakılır. */
  async function follow(startedAt: number) {
    setLoading(true);
    setError(null);
    try {
      while (alive.current) {
        await new Promise((r) => setTimeout(r, 2000));
        const job = (await fetch("/api/import/crawl").then((r) => r.json())).job;
        if (!job || job.startedAt !== startedAt) throw new Error("Tarama yarıda kesildi (sunucu yeniden başladı) — tekrar dene.");
        setProgress({ done: job.done, max: job.maxPages });
        if (job.status === "running") continue;
        if (job.status === "error") throw new Error(job.error ?? "Tarama başarısız oldu");
        await loadRuns();
        if (job.runId) await loadRun(job.runId);
        else if (job.result) (setResult(job.result), setCurrentId(null));
        return;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bir şeyler ters gitti");
    } finally {
      setLoading(false);
      setProgress(null);
    }
  }

  async function crawl(e: React.FormEvent) {
    e.preventDefault();
    const v = url.trim();
    if (!v) return;
    setError(null);
    try {
      const res = await fetch("/api/import/crawl", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: v, maxPages }),
      });
      if (res.status === 401) {
        window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Tarama başarısız oldu");
      await follow(data.job.startedAt);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bir şeyler ters gitti");
    }
  }

  return (
    <div className="space-y-8">
      <AuditScopeTabs active="site" />
      <ToolPageHeader
        breadcrumbLabel="Site Denetimi"
        title="Sitenin tüm sayfaları sağlıklı mı?"
        body="Tüm siteni tara: sağlık skoru, hatalar/uyarılar/bildirimler, tematik puanlar ve her sorun için neden önemli, nasıl düzeltilir."
      />

      <form
        onSubmit={crawl}
        className="flex flex-col sm:flex-row gap-2 rounded-2xl border border-border bg-panel shadow-[0_1px_2px_rgba(13,18,28,0.05)] p-2 shadow-sm transition-all focus-within:border-accent/50 focus-within:shadow-lg focus-within:shadow-accent/10"
      >
        <div className="flex flex-1 items-center gap-2 px-3">
          <span className="text-ink/45">🌐</span>
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Taranacak site — ör. siteniz.com"
            disabled={loading}
            className="w-full bg-transparent py-2.5 text-sm outline-none placeholder:text-ink/60 disabled:opacity-60"
          />
        </div>
        <div className="flex gap-2">
          <select
            value={maxPages}
            onChange={(e) => setMaxPages(Number(e.target.value))}
            disabled={loading}
            className="rounded-xl border border-border bg-panel px-3 py-2.5 text-sm font-medium text-ink/70 outline-none"
            title="En fazla taranacak sayfa"
          >
            {PAGE_LIMITS.filter((n) => n <= pageCap).map((n) => (
              <option key={n} value={n}>{n} sayfa</option>
            ))}
          </select>
          <button
            type="submit"
            disabled={loading || !url.trim()}
            className="rounded-[10px] bg-accent px-6 py-2 text-sm font-medium text-white shadow-md shadow-accent/25 hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Taranıyor…" : "Siteyi tara →"}
          </button>
        </div>
      </form>

      {loading && (
        <div className="rounded-2xl border border-border bg-panel shadow-[0_1px_2px_rgba(13,18,28,0.05)] p-5">
          <div className="flex items-center gap-3 text-sm text-ink/70">
            <span className="h-4 w-4 rounded-full border-2 border-accent border-t-transparent animate-spin" />
            {progress?.done ? `${progress.done} / ${progress.max} sayfa tarandı` : "Sitemap okunuyor, sayfalar ve linkler taranıyor…"}{" "}
            <span className="tabular-nums text-ink/60">{elapsed} sn</span>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-accent transition-all duration-1000" style={{ width: `${progress ? Math.max(3, (progress.done / progress.max) * 100) : 3}%` }} />
          </div>
          <p className="mt-2 text-xs text-ink/60">Tarama arka planda sürer: sayfadan ayrılabilirsin, döndüğünde burada kaldığı yerden görünür. Site robots.txt&apos;de bekleme süresi istiyorsa (Crawl-delay) sayfalar tek tek ve daha yavaş taranır.</p>
        </div>
      )}

      <ErrorBlock message={error} />

      {project?.domain && <SiteUrlsCard site={project.domain} />}
      {project?.domain && <OwnCitationsCard site={project.domain} />}

      {runs === null && !result && (
        <div className="space-y-3 animate-pulse">
          <div className="grid gap-4 lg:grid-cols-3">
            {[0, 1, 2].map((i) => <div key={i} className="h-44 rounded-2xl bg-muted" />)}
          </div>
          <div className="h-28 rounded-2xl bg-muted" />
        </div>
      )}

      {runs !== null && runs.length === 0 && !result && !loading && (
        <GhostChart
          title="Henüz site taraması yok"
          body="Yukarıya sitenin adresini yaz — sağlık skoru, hatalar, uyarılar, durum kodları ve tık derinliği burada tek bir raporla gösterilir."
        />
      )}

      {result && <SiteAuditReport result={result} runs={runs ?? []} currentId={currentId} onSelectRun={loadRun} />}

      {project?.domain && <InternalLinksCard refreshKey={runs?.[0]?.id} />}

      {project?.domain && <MetaSchemaAltCard />}

      <MonitorSection />


    </div>
  );
}
