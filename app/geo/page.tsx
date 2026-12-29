"use client";

import { COUNTRIES } from "@/lib/country";
import { RetrievedVsCited } from "@/components/tool/RetrievedVsCited";
import { YouTubeVisibility } from "@/components/tool/YouTubeVisibility";
import { WatchUrlButton } from "@/components/tool/WatchUrlButton";
import { CompetitorSuggestions } from "@/components/tool/CompetitorSuggestions";
import { PromptTags } from "@/components/tool/PromptTags";
import { MonitorScheduleBar } from "@/components/tool/MonitorScheduleBar";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { UnderlineTabs, Drawer, ErrorBlock, PageHeader, Card, EmptyBlock, BTN1, BTN2 } from "@/components/ui";
import { useProject } from "@/components/ProjectProvider";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { EngineId, GeoRunResult, GeoVisibilitySummary, SourceDomainStat, SourceDomainType, TopicVisibility, UrlStat, UrlType } from "@/types";
import UsageMeter from "@/components/UsageMeter";
import { fetchUsage } from "@/lib/usage-client";
import GradientBar from "@/components/GradientBar";
import SavedPromptsPanel from "@/components/SavedPromptsPanel";
import ScoreBadge from "@/components/ScoreBadge";
import GeoOverview from "@/components/tool/GeoOverview";
import GeoDashboard from "@/components/tool/GeoDashboard";
import GeoSummaryCard from "@/components/tool/GeoSummaryCard";
import PromptSuggestions from "@/components/tool/PromptSuggestions";
import ProductVisibility from "@/components/tool/ProductVisibility";
import QuickGeoAnalyze from "@/components/tool/QuickGeoAnalyze";
import OnboardingWizard from "@/components/OnboardingWizard";
import PersonaPrompts from "@/components/tool/PersonaPrompts";
import { BattlecardsTab, OpportunitiesTab } from "@/components/tool/GeoInsights";
import GeoActionsTab from "@/components/tool/GeoActions";
import TopicMatrix from "@/components/tool/TopicMatrix";
import ActionPlan from "@/components/tool/ActionPlan";
import GeoReadinessTab from "@/components/tool/GeoReadiness";
import GeoPerceptionTab from "@/components/tool/GeoPerception";
import GeoFanoutTab from "@/components/tool/GeoFanout";
import AiLogTab from "@/components/tool/AiLogTab";
import ImpactTab from "@/components/tool/ImpactTab";
import FactsTab from "@/components/tool/FactsTab";
import AnalystTab from "@/components/tool/AnalystTab";
import EntityPresence from "@/components/tool/EntityPresence";
import { GEO_TEST_MAX_PROMPTS, parsePromptLine } from "@/lib/prompt-line";
import PromptResults, { RunProgress, groupRuns } from "@/components/tool/PromptResults";

interface GeoHistoryRun {
  id: number;
  brandName: string;
  brandDomain: string;
  demoMode: boolean;
  summaries: GeoVisibilitySummary[];
  createdAt: string;
}

const TREND_COLORS = ["#7c3aed", "#059669", "#dc2626", "#d97706", "#2563eb", "#db2777"];

const ENGINE_LABEL: Record<EngineId, string> = {
  openai: "ChatGPT (OpenAI)",
  anthropic: "Claude (Anthropic)",
  google: "Gemini (Google)",
  perplexity: "Perplexity",
  deepseek: "DeepSeek",
  xai: "Grok (xAI)",
  meta: "Meta AI",
  microsoft: "Copilot",
  google_aio: "Google AI Overviews",
};

// Pre-checked by default — the four engines with a real API integration. DeepSeek/Grok
// have real integrations too but are opt-in by default to keep a first run fast; Meta AI
// and Copilot have no public API at all (see lib/geo-providers.ts) so they always run
// simulated — still useful to include since they're real, commonly-cited GEO surfaces.
const DEFAULT_ENGINES: EngineId[] = ["openai", "anthropic", "google", "google_aio"];

const EN_PROMPT_PRESET = "best tools for [your category]\nhow to choose a [your category] tool\n[brand] vs [competitor]";
const TR_PROMPT_PRESET =
  "[kategori] için en iyi markalar hangileri?\nİstanbul'da [kategori] konusunda hangi firmayı önerirsiniz?\n[marka] güvenilir mi?\n[marka] ile [rakip] arasındaki fark ne?";

// 8-category domain-type taxonomy (Kart: Overview/Domain/URL metrics spec §8).
const DOMAIN_TYPE_COLOR: Record<SourceDomainType, string> = {
  You: "bg-seo",
  Competitor: "bg-danger",
  Corporate: "bg-blue-400",
  Retail: "bg-pink-400",
  Editorial: "bg-orange-400",
  Government: "bg-slate-500",
  Reference: "bg-accent",
  UGC: "bg-warn",
  Other: "bg-ink/20",
};

const DOMAIN_TYPE_LABEL: Record<SourceDomainType, string> = {
  You: "Siz",
  Competitor: "Rakip",
  Corporate: "Kurumsal",
  Retail: "E-ticaret",
  Editorial: "Editoryal",
  Government: "Kamu/Kurum",
  Reference: "Referans",
  UGC: "Kullanıcı içeriği",
  Other: "Diğer",
};

const DOMAIN_TYPE_ORDER: SourceDomainType[] = ["You", "Competitor", "Corporate", "Retail", "Editorial", "Government", "Reference", "UGC", "Other"];

// 11-category URL-type taxonomy (Kart §8).
const URL_TYPE_LABEL: Record<UrlType, string> = {
  Home: "Ana sayfa",
  Category: "Kategori",
  Product: "Ürün",
  Listicle: "Listicle",
  Comparison: "Karşılaştırma",
  Profile: "Profil",
  Alternative: "Alternatif",
  Discussion: "Tartışma",
  HowTo: "Nasıl yapılır",
  Article: "Makale",
  Other: "Diğer",
};

/** Kart §6 — Retrieval rate/Citation rate are averages, never percentages: never ×100, never "%". */
function fmtRate(n: number): string {
  return n.toFixed(2);
}

interface BrandRow {
  name: string;
  domain: string;
  /** Alt markalar (projeden): GEO testine ve ekrandaki hesaplara gider. */
  aliases?: string[];
}

interface PromptInput {
  text: string;
  topic: string;
}



const RESULTS_TABS = ["overview", "analyst", "actions", "impact", "facts", "visibility", "sentiment", "prompts", "sources", "urls", "rivals", "opportunities", "library", "entity", "perception", "readiness", "fanout", "botlog", "topics"] as const;
type ResultsTab = (typeof RESULTS_TABS)[number];

export default function GeoPage() {
  const [brand, setBrand] = useState<BrandRow>({ name: "", domain: "" });
  const [competitors, setCompetitors] = useState<BrandRow[]>([{ name: "", domain: "" }]);
  const [promptsText, setPromptsText] = useState(
    "best tools for [your category]\nhow to choose a [your category] tool\n[brand] vs [competitor]"
  );
  const [engines, setEngines] = useState<EngineId[]>(DEFAULT_ENGINES);
  // Sunucuda ölçülebilen motorlar; anahtarı olmayan motor seçenek olarak gösterilmez.
  const [available, setAvailable] = useState<EngineId[] | null>(null);
  useEffect(() => { fetchUsage().then((u) => u?.engines && setAvailable(u.engines)); }, []);
  const liveEngines = available ? engines.filter((e) => available.includes(e)) : engines;
  const [country, setCountry] = useState(""); // boş = projenin "Pazar" ayarı
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [runs, setRuns] = useState<GeoRunResult[] | null>(null);
  const [summaries, setSummaries] = useState<GeoVisibilitySummary[] | null>(null);
  const [sourceDistribution, setSourceDistribution] = useState<SourceDomainStat[] | null>(null);
  const [urlStats, setUrlStats] = useState<UrlStat[] | null>(null);
  const [chatCount, setChatCount] = useState<number>(0);
  const [insufficientData, setInsufficientData] = useState(false);
  const [engineNotes, setEngineNotes] = useState<string[]>([]);
  const [topicBreakdown, setTopicBreakdown] = useState<TopicVisibility[] | null>(null);
  const [brandedSplit, setBrandedSplit] = useState<{ branded: number; discovery: number } | null>(null);
  const [suggesting, setSuggesting] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [previousSummaries, setPreviousSummaries] = useState<GeoVisibilitySummary[] | null>(null);
  const [previousRunAt, setPreviousRunAt] = useState<string | null>(null);
  const [clientId, setClientId] = useState<number | null>(null);
  const [history, setHistory] = useState<GeoHistoryRun[] | null>(null);
  const [runResultsFilter, setRunResultsFilter] = useState("");
  const [runEngineFilter, setRunEngineFilter] = useState<EngineId | "all">("all");
  const [resultsTab, setResultsTab] = useState<ResultsTab>("overview");
  // Sekme adres satırında (?tab=…): yenileyince ve paylaşılan linkte aynı sekme açılır.
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab") as ResultsTab | null;
    if (t && RESULTS_TABS.includes(t)) setResultsTab(t);
  }, []);
  useEffect(() => {
    const u = new URL(window.location.href);
    if ((u.searchParams.get("tab") ?? "overview") === resultsTab) return;
    if (resultsTab === "overview") u.searchParams.delete("tab");
    else u.searchParams.set("tab", resultsTab);
    window.history.replaceState(null, "", u);
  }, [resultsTab]);
  const [testOpen, setTestOpen] = useState(false);
  // Hazırlık bitip asıl test başlayınca çekmece kapanır; ilerleme sayfada görünür.
  useEffect(() => {
    if (loading) {
      setTestOpen(false);
      setWizardOpen(false);
    }
  }, [loading]);
  const [restoredAt, setRestoredAt] = useState<string | null>(null);
  const summariesRef = useRef<GeoVisibilitySummary[] | null>(null);
  useEffect(() => {
    summariesRef.current = summaries;
  }, [summaries]);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [overviewKey, setOverviewKey] = useState(0);
  const [manualOpen, setManualOpen] = useState(false);
  const autoRunRef = useRef(false);

  // Sayfa açılınca son testin sonuçlarını göster (grafikler hemen görünsün; rakip kartları ve fırsatlar dahil).
  // Aktif proje değişince o projenin markası, rakipleri ve son testi yüklenir.
  const { project, ready: projectReady } = useProject();
  const loadedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!projectReady) return;
    if (new URLSearchParams(window.location.search).get("clientId")) return;
    const key = project?.domain ?? "";
    const switched = loadedFor.current !== null && loadedFor.current !== key;
    loadedFor.current = key;
    if (project) {
      setClientId(project.id);
      setBrand({ name: project.name, domain: project.domain, aliases: project.aliases ?? [] });
      setCompetitors(project.competitors.length ? project.competitors : [{ name: "", domain: "" }]);
    }
    if (switched) {
      // Önceki projenin sonuçları yeni projede görünmesin.
      summariesRef.current = null;
      setSummaries(null);
      setRuns(null);
      setSourceDistribution(null);
      setTopicBreakdown(null);
      setRestoredAt(null);
    }
    fetch(`/api/geo/latest${project ? `?domain=${encodeURIComponent(project.domain)}` : ""}`)
      .then((r) => (r.ok ? r.json() : { run: null }))
      .then(({ run, urlStats: savedUrlStats }) => {
        if (!run || !run.runs?.length || summariesRef.current) return;
        if (project && run.brand?.domain !== project.domain) return;
        if (!project) {
          setBrand(run.brand);
          if (run.competitors?.length) setCompetitors(run.competitors);
        } else if (!project.competitors.length && run.competitors?.length) setCompetitors(run.competitors);
        setRuns(run.runs);
        if (Array.isArray(savedUrlStats)) setUrlStats(savedUrlStats);
        setSourceDistribution(run.sourceDistribution);
        setTopicBreakdown(run.topicBreakdown);
        setDemoMode(run.demoMode);
        setChatCount(run.runs.length);
        const seen = new Set<string>();
        const lines: string[] = [];
        for (const r of run.runs as GeoRunResult[]) {
          if (seen.has(r.promptText)) continue;
          seen.add(r.promptText);
          lines.push(r.topic && r.topic !== "Genel" ? `${r.topic}: ${r.promptText}` : r.promptText);
        }
        setPromptsText(lines.slice(0, GEO_TEST_MAX_PROMPTS).join("\n"));
        setRestoredAt(run.createdAt);
        setSummaries(run.summaries);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectReady, project?.domain]);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("clientId");
    if (!id) return;
    fetch(`/api/clients/${id}`)
      .then((res) => res.json())
      .then((data) => {
        if (!data.client) return;
        setClientId(data.client.id);
        setManualOpen(true);
        setBrand({ name: data.client.name, domain: data.client.domain });
        if (data.client.competitors.length > 0) setCompetitors(data.client.competitors);
      })
      .catch(() => {});
  }, []);

  const prompts = useMemo(
    () => promptsText.split("\n").map((p) => p.trim()).filter(Boolean).map(parsePromptLine),
    [promptsText]
  );

  // Fires exactly once after the onboarding wizard finishes — waits for the brand/prompts
  // state it just set to actually land (state updates aren't visible in the same tick the
  // wizard's onComplete callback runs in) before auto-submitting the real GEO test.
  useEffect(() => {
    if (autoRunRef.current && brand.name && brand.domain && prompts.length > 0) {
      autoRunRef.current = false;
      runTest();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brand, prompts]);

  function handleWizardComplete(wizardBrand: BrandRow, wizardCompetitors: BrandRow[], wizardPromptsText: string) {
    setBrand(wizardBrand);
    setCompetitors(wizardCompetitors.length > 0 ? wizardCompetitors : [{ name: "", domain: "" }]);
    setPromptsText(wizardPromptsText);
    // Deliberately NOT closing the wizard here — it stays mounted showing its own
    // "running" animation (driven by the `running` prop below) until the real test this
    // triggers actually finishes, then closes itself.
    autoRunRef.current = true;
  }

  function updateCompetitor(i: number, field: keyof BrandRow, value: string) {
    setCompetitors((prev) => prev.map((c, idx) => (idx === i ? { ...c, [field]: value } : c)));
  }

  // Fills the textarea with brand-grounded prompts from /api/geo/suggest-prompts (LLM-backed,
  // demo-template fallback) instead of a new user staring at a blank "one prompt per line" box.
  async function suggestPrompts() {
    if (!brand.name || !brand.domain) {
      setError("Prompt önerisi için önce marka adı ve alan adını girin.");
      return;
    }
    setSuggesting(true);
    setError(null);
    try {
      const res = await fetch("/api/geo/suggest-prompts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brand,
          competitors: competitors.filter((c) => c.name && c.domain),
        }),
      });
      if (res.status === 401) {
        window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Prompt önerisi başarısız oldu");
      const lines = (data.suggestions as { topic: string; text: string }[]).map((s) => `${s.topic}: ${s.text}`);
      setPromptsText(lines.join("\n"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bir şeyler ters gitti");
    } finally {
      setSuggesting(false);
    }
  }

  async function runTest(e?: React.FormEvent) {
    e?.preventDefault();
    if (!brand.name || !brand.domain) {
      setError("Marka adını ve alan adını gir.");
      return;
    }
    if (prompts.length === 0) {
      setError("En az bir soru gir.");
      return;
    }
    if (liveEngines.length === 0) {
      setError("En az bir AI motoru seç.");
      return;
    }
    setLoading(true);
    setError(null);
    setRuns(null);
    setSummaries(null);
    setSourceDistribution(null);
    setUrlStats(null);
    setChatCount(0);
    setInsufficientData(false);
    setTopicBreakdown(null);
    setBrandedSplit(null);
    setPreviousSummaries(null);
    setPreviousRunAt(null);
    setHistory(null);
    setRunResultsFilter("");
    setRunEngineFilter("all");
    setResultsTab("overview");
    setRestoredAt(null);
    try {
      const res = await fetch("/api/geo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brand,
          competitors: competitors.filter((c) => c.name && c.domain),
          prompts: prompts.slice(0, GEO_TEST_MAX_PROMPTS),
          engines: liveEngines,
          ...(country ? { country } : {}),
        }),
      });
      if (res.status === 401) {
        window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Test başarısız oldu");
      setRuns(data.runs);
      setSummaries(data.summaries);
      setOverviewKey((k) => k + 1);
      setSourceDistribution(data.sourceDistribution);
      if (Array.isArray(data.urlStats)) setUrlStats(data.urlStats);
      if (typeof data.chatCount === "number") setChatCount(data.chatCount);
      setInsufficientData(Boolean(data.insufficientData));
      setEngineNotes(Array.isArray(data.engineNotes) ? data.engineNotes : []);
      window.dispatchEvent(new Event("epicsem:usage-changed"));
      if (Array.isArray(data.topicBreakdown)) setTopicBreakdown(data.topicBreakdown);
      if (data.brandedSplit) setBrandedSplit(data.brandedSplit);
      setDemoMode(data.demoMode);
      if (data.previousRun) {
        setPreviousSummaries(data.previousRun.summaries);
        setPreviousRunAt(data.previousRun.createdAt);
      }
      if (Array.isArray(data.history)) setHistory(data.history);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bir şeyler ters gitti");
    } finally {
      setLoading(false);
    }
  }

  const chartData = summaries?.map((s) => ({
    name: s.brand,
    "Görünürlük": Math.round(s.visibility * 100),
    "Pazar payı": Math.round(s.shareOfVoice * 100),
  }));

  // Trend chart: one line per brand in the CURRENT comparison, plotted across every
  // historical run recorded for this domain — a brand that wasn't tracked in an older
  // run just has no point there (connectNulls skips the gap instead of dropping to 0).
  const trendData = useMemo(() => {
    if (!history || history.length < 2) return null;
    return history.map((h) => {
      const point: Record<string, string | number> = {
        date: new Date(h.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      };
      h.summaries.forEach((s) => {
        point[s.brand] = Math.round(s.visibility * 100);
      });
      return point;
    });
  }, [history]);
  const trendBrands = summaries?.map((s) => s.brand) ?? [];

  // Same history rows as the visibility trend, plotting avgSentiment instead — real,
  // already-persisted data (geo_runs.summaries_json includes avgSentiment per brand per
  // run), so this costs nothing extra to compute. A brand/run with no sentiment score
  // yet (avgSentiment null — e.g. it was never mentioned) just leaves a gap in its line.
  const sentimentTrendData = useMemo(() => {
    if (!history || history.length < 2) return null;
    return history.map((h) => {
      const point: Record<string, string | number> = {
        date: new Date(h.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      };
      h.summaries.forEach((s) => {
        if (s.avgSentiment != null) point[s.brand] = s.avgSentiment;
      });
      return point;
    });
  }, [history]);

  // The three headline numbers, own-brand only — mirrors the stat-card row real
  // AI-visibility dashboards (e.g. Arvow's LLM Visibility Tracker) lead with, instead
  // of making you read them out of the comparison table below.
  const ownSummary = summaries?.find((s) => s.domain === brand.domain) ?? summaries?.[0] ?? null;
  // Kaynak dağılımında E-ticaret olanlar (elle işaretlenenler dahil) — rakip kartı mağaza önerisini buna göre verir.
  const retailDomains = useMemo(() => (sourceDistribution ?? []).filter((d) => d.type === "Retail").map((d) => d.domain.toLowerCase().replace(/^www\./, "")), [sourceDistribution]);
  const ownRef = useMemo(() => ({ name: ownSummary?.brand ?? brand.name, domain: ownSummary?.domain ?? brand.domain, aliases: brand.aliases }), [ownSummary, brand]);
  const competitorRefs = useMemo(
    () => (summaries ?? []).filter((s) => s.domain !== ownRef.domain).map((s) => ({ name: s.brand, domain: s.domain })),
    [summaries, ownRef]
  );

  // Per-AI-engine breakdown (ChatGPT vs Claude vs Gemini vs Perplexity vs …) — the
  // "LLM Breakdown" panel real AI-visibility dashboards (e.g. Arvow) show next to their
  // headline number. Only computable from the current run's raw results (engine-level
  // data isn't persisted in geo_runs, only brand/topic aggregates), so this reflects the
  // latest test only, not history.
  const engineBreakdown = useMemo(() => {
    if (!runs || runs.length === 0) return null;
    const byEngine = new Map<EngineId, { mentioned: number; total: number; sentiments: number[] }>();
    for (const r of runs) {
      const cur = byEngine.get(r.engine) ?? { mentioned: 0, total: 0, sentiments: [] };
      cur.total += 1;
      if (r.mentioned) cur.mentioned += 1;
      if (r.sentiment != null) cur.sentiments.push(r.sentiment);
      byEngine.set(r.engine, cur);
    }
    return Array.from(byEngine.entries())
      .map(([engine, v]) => ({
        engine,
        visibility: Math.round((v.mentioned / v.total) * 100),
        sentiment: v.sentiments.length ? Math.round(v.sentiments.reduce((a, b) => a + b, 0) / v.sentiments.length) : null,
        total: v.total,
      }))
      .sort((a, b) => b.visibility - a.visibility);
  }, [runs]);

  const filteredRuns = runs?.filter(
    (r) =>
      (runEngineFilter === "all" || r.engine === runEngineFilter) &&
      (runResultsFilter.trim() === "" || r.promptText.toLowerCase().includes(runResultsFilter.trim().toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={brand.name && runs?.length ? `AI'da ${brand.name} ne kadar görünüyor?` : "GEO Görünürlük"}
        description={
          runs?.length
            ? `${new Set(runs.map((r) => r.promptText)).size} prompt · ${new Set(runs.map((r) => r.engine)).size} motor · ${runs.length} AI cevabı${(() => {
                // Fiyat sayfası 3 motor söylüyor: biri bu testte cevap vermediyse (kredi, kesinti) açıkça yazılsın.
                const missing = (["openai", "anthropic", "google"] as const).filter((e) => !runs.some((r) => r.engine === e)).map((e) => ({ openai: "ChatGPT", anthropic: "Claude", google: "Gemini" })[e]);
                return missing.length ? ` · bu testte ${missing.join(", ")} ölçülemedi` : "";
              })()}${restoredAt ? ` · son test ${new Date(restoredAt).toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : ""}`
            : "Markanın ChatGPT, Gemini, Claude ve Google AI Overviews cevaplarında ne sıklıkla, kaçıncı sırada ve hangi kaynaklarla geçtiği."
        }
        actions={
          <div className="flex items-center gap-2">
            {runs?.length ? <Link href="/geo/rapor" className={BTN2}>Rapor</Link> : null}
            <button type="button" onClick={() => setManualOpen(true)} className={BTN2}>
              Ayarlar
            </button>
            <button type="button" onClick={() => setTestOpen(true)} disabled={loading} className={BTN1}>
              {loading ? "Test çalışıyor…" : "+ Yeni test"}
            </button>
          </div>
        }
      />

      {runs?.length && brand.domain && !demoMode ? (
        <MonitorScheduleBar domain={brand.domain.toLowerCase()} promptTotal={new Set(runs.map((r) => r.promptText)).size} engineCount={new Set(runs.map((r) => r.engine)).size} lastRunAt={restoredAt} />
      ) : null}

      <Drawer isOpen={testOpen} onClose={() => setTestOpen(false)} eyebrow="GEO" title="Yeni test" subtitle="Sitenin adresini yaz — marka, rakipler ve promptlar otomatik çıkarılır, test hemen başlar." size="lg">
        {wizardOpen ? (
          <OnboardingWizard onComplete={handleWizardComplete} onClose={() => setWizardOpen(false)} running={loading} />
        ) : (
          <div className="space-y-3">
            <QuickGeoAnalyze onReady={handleWizardComplete} running={loading} onOpenSettings={() => { setTestOpen(false); setManualOpen(true); }} />
            <p className="text-xs text-sub">
              Her şeyi adım adım kendin seçmek istersen{" "}
              <button type="button" onClick={() => setWizardOpen(true)} className="font-medium text-accent hover:underline">
                sihirbazla kur
              </button>
              .
            </p>
          </div>
        )}
      </Drawer>

      {manualOpen && (
      <Drawer isOpen onClose={() => setManualOpen(false)} panelClassName="h-full w-screen max-w-xl overflow-y-auto border-l border-border bg-panel shadow-2xl animate-[pop-in_0.25s_ease-out]" raw header={<div className="min-w-0">
        <div>
          <div className="font-medium">Ayarlar</div>
          <div className="text-xs text-ink/60">Marka, rakipler, promptlar ve motorlar — değişiklikler bu testte kullanılır.</div>
        </div>
</div>}>
      <form onSubmit={(e) => { setManualOpen(false); runTest(e); }} className="manual-form">
        <div className="card space-y-3">
          <h2 className="font-medium text-sm">Markanız</h2>
          <div className="grid grid-cols-2 gap-3">
            <input
              value={brand.name}
              onChange={(e) => setBrand((b) => ({ ...b, name: e.target.value }))}
              placeholder="Marka adı"
              required
              className="rounded-lg bg-muted border border-border px-3 py-2 text-sm outline-none focus:border-accent"
            />
            <input
              value={brand.domain}
              onChange={(e) => setBrand((b) => ({ ...b, domain: e.target.value }))}
              placeholder="marka-domaini.com"
              required
              className="rounded-lg bg-muted border border-border px-3 py-2 text-sm outline-none focus:border-accent"
            />
          </div>
        </div>

        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-medium text-sm">Rakipler (opsiyonel)</h2>
            <button
              type="button"
              onClick={() => setCompetitors((c) => [...c, { name: "", domain: "" }])}
              className="text-xs text-accent hover:underline"
            >
              + Rakip ekle
            </button>
          </div>
          {competitors.map((c, i) => (
            <div key={i} className="grid grid-cols-2 gap-3">
              <input
                value={c.name}
                onChange={(e) => updateCompetitor(i, "name", e.target.value)}
                placeholder="Rakip adı"
                className="rounded-lg bg-muted border border-border px-3 py-2 text-sm outline-none focus:border-accent"
              />
              <input
                value={c.domain}
                onChange={(e) => updateCompetitor(i, "domain", e.target.value)}
                placeholder="rakip-domaini.com"
                className="rounded-lg bg-muted border border-border px-3 py-2 text-sm outline-none focus:border-accent"
              />
            </div>
          ))}
        </div>

        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-medium text-sm">Promptlar (satır satır)</h2>
            <div className="flex gap-2 text-xs">
              <button
                type="button"
                onClick={suggestPrompts}
                disabled={suggesting}
                className="text-accent hover:underline disabled:opacity-50"
              >
                {suggesting ? "Öneriler hazırlanıyor…" : "✨ Prompt öner"}
              </button>
              <span className="text-ink/20">·</span>
              <button type="button" onClick={() => setPromptsText(EN_PROMPT_PRESET)} className="text-accent hover:underline">
                EN örnek
              </button>
              <span className="text-ink/20">·</span>
              <button type="button" onClick={() => setPromptsText(TR_PROMPT_PRESET)} className="text-accent hover:underline">
                TR örnek
              </button>
            </div>
          </div>
          <textarea
            value={promptsText}
            onChange={(e) => setPromptsText(e.target.value)}
            rows={4}
            className="w-full rounded-lg bg-muted border border-border px-3 py-2 text-sm outline-none focus:border-accent font-mono"
          />
          <p className="text-xs text-ink/45">
            Bir satırı <code>Konu: prompt metni</code> şeklinde yazarsanız (örn. <code>Fiyat: X ne kadar tutar?</code>)
            sonuçlarda konu bazında görünürlük kırılımı çıkar — konu vermezseniz &ldquo;Genel&rdquo; sayılır.
          </p>
          <PersonaPrompts
            brand={brand.name}
            competitors={competitors.map((c) => c.name).filter(Boolean)}
            onAdd={(lines) => setPromptsText((t) => (t.trim() ? t.trim() + "\n" : "") + lines.join("\n"))}
          />
          <div className="rounded-lg border border-accent/20 bg-accent/5 px-3 py-2 text-xs text-ink/60">
            <span className="font-medium text-accent">🇹🇷 Türkiye pazarı ipucu:</span> LLM&apos;ler Türkçe bir
            soruyu İngilizce eşdeğerinden farklı bir kaynak karışımıyla yanıtlayabiliyor — hedef kitleniz Türkiye
            ise <button type="button" onClick={() => setPromptsText(TR_PROMPT_PRESET)} className="text-accent hover:underline font-medium">TR örneği</button> ile
            de test edin, İngilizce sonucun aynen geçerli olacağını varsaymayın.
          </div>
          <UsageMeter metric="promptSuggestions" />
        </div>

        <div className="card space-y-3">
          <h2 className="font-medium text-sm">Motorlar</h2>
          <div className="flex flex-wrap gap-4 text-sm">
            {(available ?? (Object.keys(ENGINE_LABEL) as EngineId[])).map((eng) => (
              <label key={eng} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={engines.includes(eng)}
                  onChange={(e) =>
                    setEngines((prev) =>
                      e.target.checked ? [...prev, eng] : prev.filter((x) => x !== eng)
                    )
                  }
                />
                {ENGINE_LABEL[eng]}
              </label>
            ))}
          </div>
          <label className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-ink/70">Hangi ülkeden sorulsun</span>
            <select value={country} onChange={(e) => setCountry(e.target.value)} className="rounded-lg border border-border bg-panel px-2 py-1 text-sm">
              <option value="">Proje ayarındaki pazar</option>
              {COUNTRIES.map((c) => (
                <option key={c.iso} value={c.iso}>{c.name}</option>
              ))}
            </select>
            <span className="text-xs text-ink/60">AI web aramasını bu ülkeden yapar; trend ve karşılaştırma aynı ülkenin testleriyle yapılır.</span>
          </label>
        </div>

        <div className="flex items-center justify-between gap-4 bg-muted/50 px-6 py-4">
          <span className={`text-xs ${prompts.length > GEO_TEST_MAX_PROMPTS ? "font-medium text-danger-ink" : "text-ink/60"}`}>
            {prompts.length > GEO_TEST_MAX_PROMPTS && `${prompts.length} soru var; bir testte ilk ${GEO_TEST_MAX_PROMPTS} soru sorulur. `}
            {Math.min(prompts.length, GEO_TEST_MAX_PROMPTS)} soru × {liveEngines.length} motor = <b className="text-ink/70">{Math.min(prompts.length, GEO_TEST_MAX_PROMPTS) * liveEngines.length}</b> sorgu
          </span>
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-accent text-white px-6 py-2.5 text-sm font-medium shadow-md shadow-accent/25 hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {loading ? "Çalışıyor…" : "Testi çalıştır →"}
          </button>
        </div>
      </form>
      </Drawer>
      )}


      <ErrorBlock message={error} />

      {engineNotes.length > 0 && (
        <div className="rounded-xl border border-warn/30 bg-warn/5 px-4 py-3 text-sm text-ink/80">
          <div className="font-medium text-warn-ink">Bazı AI motorları bu testte çalışmadı</div>
          <ul className="mt-1 list-disc pl-5 text-sub">
            {engineNotes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
          <div className="mt-1 text-xs text-sub">Sonuçlar sadece cevap veren motorlara göre hesaplandı; çalışmayan motorlar kotadan düşülmedi. Anahtarları Entegrasyonlar sayfasından ya da Render ortam değişkenlerinden kontrol et.</div>
        </div>
      )}

      {insufficientData && summaries && (
        <div className="card border-ink/20 text-ink/60 text-sm">
          Bu koşuda yalnızca {chatCount} sohbet var (prompt × motor). 10 sohbetin altında metrikler istatistiksel
          olarak gürültülü olabilir — aşağıdaki değerleri yönlendirici olarak okuyun, kesin kabul etmeyin.
        </div>
      )}

      {loading && <RunProgress prompts={prompts.slice(0, GEO_TEST_MAX_PROMPTS).map((p) => p.text)} engines={liveEngines} />}

      {(() => {
        // 12 sekme 5 gruba indirildi (impeccable critique): grup sekmesi + gerekirse alt seçim.
        const GROUPS = [
          { label: "Özet", subs: [["overview", "Özet", ""]] },
          { label: "Aksiyonlar", subs: [
            ["actions", "Yapılacaklar", "AI'da daha çok görünmen için yapman gereken işler, en etkiliden başlayarak."],
            ["opportunities", "Fırsatlar", "Senin geçmediğin ya da az geçtiğin sorular: hangisi için içerik yazmalısın."],
            ["analyst", "AI yorumu", "Son testin kısa yorumu: ne oldu, neden, şimdi ne yapmalı."],
            ["readiness", "Site teknik kontrolü", "AI botları siteni okuyabiliyor mu? Eksik teknik ayarlar ve düzeltmeleri."],
            ["facts", "Yanlış bilgiler", "AI'ın markan hakkında söylediği yanlış ya da eski bilgiler."],
            ["impact", "Yapılanların etkisi", "Yayınladığın içerik ya da yaptığın işten sonra görünürlüğün değişti mi?"],
          ] },
          { label: "Promptlar", count: runs ? new Set(runs.map((r) => r.promptText)).size : null, subs: [
            ["prompts", "Sonuçlar", "Her soruda AI seni anmış mı, hangi sırada, kimi önermiş."],
            ["fanout", "AI'ın aramaları", "AI cevap verirken Google'da ne aradı."],
            ["library", "Prompt kütüphanesi", "Takip ettiğin sorular: ekle, çıkar, düzenle."],
          ] },
          { label: "Rakipler ve kaynaklar", count: competitorRefs.length || null, subs: [
            ["rivals", "Rakipler", "Rakiplerin hangi sorularda senden önde."],
            ["topics", "Konular", "Her konuda sen ve rakipler kaç cevapta geçiyor, kim önde."],
            ["sources", "Kaynaklar", "AI cevap verirken hangi sitelere bakıyor ve hangilerini gösteriyor."],
            ["urls", "Sayfalar", "AI'ın en çok gösterdiği tek tek sayfalar."],
          ] },
          { label: "Marka algısı", subs: [
            ["perception", "Algı", "AI markanı hangi sözlerle anlatıyor, artıların ve eksiklerin neler."],
            ["sentiment", "Duygu", "AI markandan olumlu mu olumsuz mu bahsediyor (0-100)."],
          ] },
          { label: "Diğer", subs: [
            ["visibility", "Görünürlük", "Markaların görünürlüğü zaman içinde nasıl değişti."],
            ["entity", "Bilgi grafı", "Markan Wikipedia, Wikidata gibi kaynaklarda tanımlı mı."],
            ["botlog", "AI bot ziyaretleri", "ChatGPT, Claude gibi botlar siteni ne zaman ziyaret etti."],
          ] },
        ] as const;
        const g = Math.max(0, GROUPS.findIndex((x) => x.subs.some(([k]) => k === resultsTab)));
        return (
          <>
            <UnderlineTabs value={g} onChange={(i) => setResultsTab(GROUPS[i].subs[0][0])} tabs={GROUPS.map((x) => ({ label: x.label, count: "count" in x ? x.count : null }))} />
            {GROUPS[g].subs.length > 1 && (
              <div role="tablist" className="flex flex-wrap gap-1.5">
                {GROUPS[g].subs.map(([k, l]) => (
                  <button
                    key={k}
                    type="button"
                    role="tab"
                    aria-selected={resultsTab === k}
                    onClick={() => setResultsTab(k)}
                    className={`h-8 rounded-[9px] px-3 text-[13px] font-medium ${resultsTab === k ? "bg-accent/5 text-ink shadow-[inset_0_0_0_1px_#BDB4FF]" : "text-sub shadow-[inset_0_0_0_1px_#E4E5E8] hover:text-ink"}`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            )}
            {(() => {
              const hint = GROUPS[g].subs.find(([k]) => k === resultsTab)?.[2];
              return hint ? <p className="-mt-1 text-[13px] text-sub">{hint}</p> : null;
            })()}
          </>
        );
      })()}

      {resultsTab === "overview" && runs && runs.length > 0 && !demoMode && <GeoSummaryCard testAt={`${restoredAt}-${overviewKey}`} />}
      {resultsTab === "overview" &&
        (runs && runs.length && brand.domain ? (
          <GeoDashboard
            runs={runs}
            brand={brand}
            competitors={competitors}
            summaries={summaries}
            runAt={restoredAt ?? new Date().toISOString()}
            onTab={(t) => setResultsTab(t)}
          />
        ) : (
          <GeoOverview refreshKey={overviewKey} onNewTest={() => setTestOpen(true)} />
        ))}
      {resultsTab === "readiness" && <GeoReadinessTab />}
      {resultsTab === "fanout" && runs && <GeoFanoutTab runs={runs} />}
      {resultsTab === "botlog" && <AiLogTab />}
      {resultsTab === "perception" && runs && <GeoPerceptionTab runs={runs} own={ownRef} competitors={competitorRefs} />}
      {resultsTab === "library" && <SavedPromptsPanel brand={brand} competitors={competitors.filter((c) => c.name && c.domain)} engines={engines} />}
      {resultsTab === "entity" &&
        (brand.name ? (
          <EntityPresence brand={brand} competitors={competitors.filter((c) => c.name)} />
        ) : (
          <EmptyBlock title="Önce bir marka seç" description="Sol alttan proje seç ya da yeni test başlat." />
        ))}
      {!summaries && !loading && !["overview", "library", "entity", "impact", "readiness", "botlog"].includes(resultsTab) && (
        <Card>
          <EmptyBlock
            title="Bu proje için test sonucu yok"
            description="Yeni test çalıştırınca promptlar, görünürlük, kaynaklar ve rakip karşılaştırması burada görünür."
            action={
              <button type="button" onClick={() => setTestOpen(true)} className={BTN1}>
                + Yeni test
              </button>
            }
          />
        </Card>
      )}

      {restoredAt && summaries && !["overview", "library", "entity", "impact", "readiness", "botlog"].includes(resultsTab) && (
        <p className="-mt-2 text-xs text-ink/60">Son test: {new Date(restoredAt).toLocaleString("tr-TR")} — yeni test çalıştırınca güncellenir.</p>
      )}
      {resultsTab === "topics" && runs && <TopicMatrix runs={runs} own={ownRef} rivals={competitorRefs} />}
      {resultsTab === "rivals" && runs && runs.length > 0 && !demoMode && <CompetitorSuggestions onAdded={() => window.location.reload()} />}
      {resultsTab === "rivals" && runs && runs.length > 0 && !demoMode && <ProductVisibility testAt={`${restoredAt}-${overviewKey}`} />}
      {resultsTab === "rivals" && runs && runs.length > 0 && !demoMode && <YouTubeVisibility />}
      {resultsTab === "rivals" && runs && <BattlecardsTab runs={runs} own={ownRef} competitors={competitorRefs} retail={retailDomains} />}
      {resultsTab === "impact" && <ImpactTab />}
      {resultsTab === "facts" && runs && <FactsTab runs={runs} brand={ownRef.name} />}
      {resultsTab === "analyst" && ownRef.domain && <AnalystTab domain={ownRef.domain} brand={ownRef.name} />}
      {resultsTab === "actions" && !demoMode && <ActionPlan />}
      {resultsTab === "actions" && runs && <GeoActionsTab runs={runs} own={ownRef} competitors={competitorRefs} onTab={(t) => setResultsTab(t)} />}
      {resultsTab === "opportunities" && runs && <OpportunitiesTab runs={runs} own={ownRef} competitors={competitorRefs} />}

      {resultsTab === "visibility" && engineBreakdown && engineBreakdown.length > 1 && (
        <div className="card">
          <h2 className="font-medium">AI motoru bazında görünürlük</h2>
          <p className="text-sm text-ink/60 mb-4">
            Son koşuda {ownSummary?.brand ?? "markanız"} hangi motorda ne kadar görünüyor — bazı motorlar sizi
            hiç anmıyorken diğerleri anabilir, bu fark hangi motora öncelik vermeniz gerektiğini gösterir.
          </p>
          <div className="space-y-3">
            {engineBreakdown.map((e) => (
              <div key={e.engine} className="flex items-center gap-3 text-sm">
                <div className="w-40 truncate text-ink/70 shrink-0">{ENGINE_LABEL[e.engine]}</div>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(2, e.visibility)}%` }} />
                </div>
                <div className="w-32 text-right text-ink/60 text-xs shrink-0">
                  %{e.visibility} görünürlük{e.sentiment != null ? ` · ${e.sentiment} ton` : ""}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {resultsTab === "sentiment" && engineBreakdown && engineBreakdown.length > 0 && (
        <div className="card">
          <h2 className="font-medium">AI motoru bazında duygu tonu</h2>
          <p className="text-sm text-ink/60 mb-4">
            Son koşuda {ownSummary?.brand ?? "markanız"} hangi motorda ne kadar olumlu tanımlanıyor — 0 en olumsuz,
            100 en olumlu.
          </p>
          <div className="space-y-3">
            {engineBreakdown
              .filter((e) => e.sentiment != null)
              .map((e) => (
                <div key={e.engine} className="flex items-center gap-3 text-sm">
                  <div className="w-40 truncate text-ink/70 shrink-0">{ENGINE_LABEL[e.engine]}</div>
                  <GradientBar value={e.sentiment as number} className="flex-1" />
                  <div className="w-24 text-right text-ink/60 text-xs shrink-0">{e.sentiment} ton</div>
                </div>
              ))}
            {engineBreakdown.every((e) => e.sentiment == null) && (
              <p className="text-sm text-ink/60">
                Bu koşuda hiçbir motorda markanız anılmadığı için bir duygu tonu ölçülemedi.
              </p>
            )}
          </div>
        </div>
      )}

      {resultsTab === "sentiment" && sentimentTrendData && (
        <div className="card">
          <h2 className="font-medium mb-1">Duygu trendi</h2>
          <p className="text-sm text-ink/60 mb-4">
            Bu domain için kaydedilen her koşuda marka bazında duygu tonu ({sentimentTrendData.length} koşu).
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sentimentTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e0f5" />
                <XAxis dataKey="date" stroke="#8a8398" fontSize={12} />
                <YAxis stroke="#8a8398" fontSize={12} domain={[0, 100]} />
                <Tooltip contentStyle={{ background: "#ffffff", border: "1px solid #e5e0f5", color: "#1e1b29" }} />
                <Legend />
                {trendBrands.map((b, i) => (
                  <Line
                    key={b}
                    type="monotone"
                    dataKey={b}
                    stroke={TREND_COLORS[i % TREND_COLORS.length]}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    connectNulls
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
      {resultsTab === "sentiment" && !sentimentTrendData && (
        <div className="card text-sm text-ink/60">
          Duygu trendini görmek için bu domain için en az 2 koşu kaydedilmiş olmalı — daha sonra tekrar çalıştırın.
        </div>
      )}

      {resultsTab === "visibility" && summaries && (
        <div className="card">
          <h2 className="font-medium mb-4">Görünürlük ve pazar payı</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e0f5" />
                <XAxis dataKey="name" stroke="#8a8398" fontSize={12} />
                <YAxis stroke="#8a8398" fontSize={12} tickFormatter={(v) => `%${v}`} />
                <Tooltip contentStyle={{ background: "#ffffff", border: "1px solid #e5e0f5", color: "#1e1b29" }} />
                <Legend />
                <Bar dataKey="Görünürlük" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Pazar payı" fill="#a78bfa" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-ink/60 text-left">
                <tr>
                  <th className="py-2 pr-4">#</th>
                  <th className="py-2 pr-4">Marka</th>
                  <th className="py-2 pr-4">Görünürlük</th>
                  <th className="py-2 pr-4">Pazar payı</th>
                  <th className="py-2 pr-4">Duygu tonu</th>
                  <th className="py-2 pr-4">Pozisyon</th>
                  <th className="py-2 pr-4">Atıf</th>
                  {previousSummaries && <th className="py-2 pr-4">Δ görünürlük</th>}
                </tr>
              </thead>
              <tbody>
                {summaries.map((s) => {
                  const prev = previousSummaries?.find((p) => p.brand === s.brand);
                  const delta = prev ? Math.round((s.visibility - prev.visibility) * 100) : null;
                  return (
                    <tr key={s.brand} className="border-t border-border">
                      <td className="py-2 pr-4 text-ink/60">{s.rank}</td>
                      <td className="py-2 pr-4 font-medium">{s.brand}</td>
                      <td className="py-2 pr-4">
                        <ScoreBadge score={Math.round(s.visibility * 100)} display={`%${Math.round(s.visibility * 100)}`} />
                      </td>
                      <td className="py-2 pr-4">
                        <ScoreBadge score={Math.round(s.shareOfVoice * 100)} display={`%${Math.round(s.shareOfVoice * 100)}`} />
                      </td>
                      <td className="py-2 pr-4">
                        <ScoreBadge score={s.avgSentiment} kind="sentiment" />
                      </td>
                      <td className="py-2 pr-4">{s.avgPosition ? `#${s.avgPosition.toLocaleString("tr-TR", { maximumFractionDigits: 1 })}` : "—"}</td>
                      <td className="py-2 pr-4">{s.citationCount}</td>
                      {previousSummaries && (
                        <td className={`py-2 pr-4 ${delta == null ? "text-ink/45" : delta > 0 ? "text-seo-ink" : delta < 0 ? "text-danger-ink" : "text-ink/60"}`}>
                          {delta == null ? "yeni" : `${delta > 0 ? "+" : ""}${delta}pp`}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-ink/45">
              {previousSummaries
                ? `Bu markanın önceki koşusuyla karşılaştırıldı (${new Date(previousRunAt ?? "").toLocaleString()}).`
                : "Bu marka için ilk kaydedilen koşu — dönemsel trendi görmek için daha sonra tekrar çalıştırın."}
            </p>
          </div>
        </div>
      )}

      {resultsTab === "visibility" && trendData && (
        <div className="card">
          <h2 className="font-medium mb-1">Görünürlük trendi</h2>
          <p className="text-sm text-ink/60 mb-4">
            Bu domain için kaydedilen her koşuda marka bazında görünürlük ({trendData.length} koşu).
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e0f5" />
                <XAxis dataKey="date" stroke="#8a8398" fontSize={12} />
                <YAxis stroke="#8a8398" fontSize={12} tickFormatter={(v) => `%${v}`} />
                <Tooltip contentStyle={{ background: "#ffffff", border: "1px solid #e5e0f5", color: "#1e1b29" }} />
                <Legend />
                {trendBrands.map((b, i) => (
                  <Line
                    key={b}
                    type="monotone"
                    dataKey={b}
                    stroke={TREND_COLORS[i % TREND_COLORS.length]}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    connectNulls
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {resultsTab === "sources" && sourceDistribution && sourceDistribution.length > 0 && (
        <div className="card">
          <h2 className="font-medium">Domain metrikleri</h2>
          <p className="text-sm text-ink/60 mb-4">
            AI motorlarının cevaplarında hangi sitelerin kaynak olarak gösterildiği. &ldquo;Oran&rdquo; cevap başına
            ortalama atıf sayısıdır; yüzde değildir, 1&apos;i geçebilir.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
            <div className="space-y-2">
              <div className="text-xs text-ink/60 mb-1">En çok atıf alan domainler</div>
              {sourceDistribution.slice(0, 8).map((d) => {
                const max = sourceDistribution[0].count;
                const width = Math.max(6, Math.round((d.count / max) * 100));
                return (
                  <div key={d.domain} className="flex items-center gap-3 text-sm">
                    <div className="w-32 truncate text-ink/70">{d.domain}</div>
                    <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                      <div className={`h-full rounded-full ${DOMAIN_TYPE_COLOR[d.type]}`} style={{ width: `${width}%` }} />
                    </div>
                    <div className="w-28 text-right text-ink/60 text-xs shrink-0">
                      {d.count} atıf · %{Math.round(d.citationShare * 100)} pay · {fmtRate(d.citationRate)} oran
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="space-y-2">
              <div className="text-xs text-ink/60 mb-1">
                Domain türleri · {sourceDistribution.reduce((s, d) => s + d.count, 0)} toplam atıf
              </div>
              {DOMAIN_TYPE_ORDER.map((type) => {
                const total = sourceDistribution.reduce((s, d) => s + d.count, 0) || 1;
                const count = sourceDistribution.filter((d) => d.type === type).reduce((s, d) => s + d.count, 0);
                if (count === 0) return null;
                return (
                  <div key={type} className="flex items-center gap-2 text-sm">
                    <span className={`inline-block w-2.5 h-2.5 rounded-full ${DOMAIN_TYPE_COLOR[type]}`} />
                    <span className="flex-1 text-ink/70">{DOMAIN_TYPE_LABEL[type]}</span>
                    <span className="text-ink/60 text-xs">{Math.round((count / total) * 100)}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {resultsTab === "sources" && sourceDistribution && sourceDistribution.some((d) => (d.chatsGap ?? 0) > 0 && !["You", "Competitor", "Corporate"].includes(d.type)) && (
        <div className="card">
          <h2 className="font-medium">Önce bu sitelere odaklan</h2>
          <p className="mb-3 text-sm text-ink/60">AI cevap verirken bu sitelere baktı ve o cevaplarda rakibin anıldı, sen anılmadın. Bu sitelerde yer almak (yazı, liste, yorum) en çok bu cevapları değiştirir.</p>
          <div className="space-y-1.5">
            {[...sourceDistribution].filter((d) => (d.chatsGap ?? 0) > 0 && !["You", "Competitor", "Corporate"].includes(d.type)).sort((a, b) => (b.chatsGap ?? 0) - (a.chatsGap ?? 0)).slice(0, 8).map((d) => (
              <div key={d.domain} className="flex items-center gap-3 text-sm">
                <span className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${DOMAIN_TYPE_COLOR[d.type]}`} />
                <span className="flex-1 truncate text-ink/80">{d.domain}</span>
                <span className="text-xs text-ink/60">{DOMAIN_TYPE_LABEL[d.type]}</span>
                <span className="w-40 shrink-0 text-right text-xs tabular-nums text-ink/70">{d.chatsGap} cevapta rakip var, sen yoksun</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {resultsTab === "sources" && sourceDistribution && sourceDistribution.some((d) => (d.chatsRetrieved ?? 0) > d.chatsCited) && (
        <RetrievedVsCited sources={sourceDistribution} answers={runs?.length ?? 0} />
      )}

      {resultsTab === "sources" && sourceDistribution && sourceDistribution.filter((d) => d.type !== "You" && d.type !== "Competitor").length > 0 && (
        <div className="card space-y-3">
          <div>
            <h2 className="font-medium">Backlink fırsatları</h2>
            <p className="text-sm text-ink/60 mt-1">
              Bu, otomatik bir link değişim ağı değil — az önceki testte AI motorlarının bu konuda zaten kaynak
              gösterdiği, markanız veya rakipleriniz olmayan siteler. AI motorlarının güvendiğini kanıtladığı bu
              siteler, gerçek bir bağlantı/mention için iletişime geçilebilecek somut bir hedef listesi oluşturur.
            </p>
          </div>
          <div className="divide-y divide-border">
            {sourceDistribution
              .filter((d) => d.type !== "You" && d.type !== "Competitor")
              .slice(0, 8)
              .map((d) => (
                <div key={d.domain} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`inline-block w-2 h-2 rounded-full shrink-0 ${DOMAIN_TYPE_COLOR[d.type]}`} />
                    <a
                      href={`https://${d.domain}`}
                      target="_blank"
                      rel="noreferrer"
                      className="truncate text-ink/80 hover:text-accent hover:underline"
                    >
                      {d.domain}
                    </a>
                    <select
                      aria-label={`${d.domain} kaynak tipi`}
                      title="Tip yanlışsa düzelt; projenin bütün testlerinde böyle sayılır"
                      value={d.type}
                      onChange={async (e) => {
                        const type = e.target.value as SourceDomainType;
                        const prev = sourceDistribution;
                        setSourceDistribution(sourceDistribution.map((x) => (x.domain === d.domain ? { ...x, type } : x)));
                        const r = await fetch("/api/project/source-type", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domain: d.domain, type }) }).catch(() => null);
                        if (!r?.ok) setSourceDistribution(prev);
                      }}
                      className="shrink-0 rounded-md border border-border bg-panel px-1 py-0.5 text-xs text-ink/70"
                    >
                      {DOMAIN_TYPE_ORDER.filter((t) => t !== "You" && t !== "Competitor").map((t) => (
                        <option key={t} value={t}>{DOMAIN_TYPE_LABEL[t]}</option>
                      ))}
                    </select>
                  </div>
                  <span className="text-xs text-ink/60 shrink-0">{d.count} atıf</span>
                </div>
              ))}
          </div>
        </div>
      )}

      {resultsTab === "urls" && urlStats && urlStats.length > 0 && (
        <div className="card">
          <h2 className="font-medium">URL metrikleri</h2>
          <p className="text-sm text-ink/60 mb-4">
            AI cevaplarının tek tek hangi sayfaları kaynak gösterdiği. Rakip sayfaları dahil, bir sayfa değişince (başlık, içerik uzunluğu, şema) haber almak için &ldquo;Değişiklikleri izle&rdquo;; değişiklikler Sayfa İzleme&apos;de görünür.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-ink/60 text-left">
                <tr>
                  <th className="py-2 pr-4">URL</th>
                  <th className="py-2 pr-4">Tür</th>
                  <th className="py-2 pr-4">Toplam atıf</th>
                  <th className="py-2 pr-4">Atıf payı</th>
                  <th className="py-2 pr-4">Atıf oranı</th>
                  <th className="py-2 pr-4"><span className="sr-only">İzle</span></th>
                </tr>
              </thead>
              <tbody>
                {urlStats.slice(0, 20).map((u) => (
                  <tr key={u.url} className="border-t border-border">
                    <td className="py-2 pr-4 max-w-xs truncate">
                      <a href={u.url} target="_blank" rel="noreferrer" className="text-ink/80 hover:text-accent hover:underline">
                        {u.url}
                      </a>
                    </td>
                    <td className="py-2 pr-4 text-ink/60 text-xs whitespace-nowrap">{URL_TYPE_LABEL[u.type]}</td>
                    <td className="py-2 pr-4">{u.totalCitations}</td>
                    <td className="py-2 pr-4 text-ink/60">%{Math.round(u.citationShare * 100)}</td>
                    <td className="py-2 pr-4 text-ink/60">{fmtRate(u.citationRate)}</td>
                    <td className="py-2 pr-4"><WatchUrlButton url={u.url} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {resultsTab === "urls" && (!urlStats || urlStats.length === 0) && (
        <div className="card text-sm text-ink/60 text-center py-6">
          Bu koşuda hiçbir yanıt bir URL&apos;ye atıf vermedi.
        </div>
      )}

      {resultsTab === "visibility" && topicBreakdown && topicBreakdown.length > 1 && (
        <div className="card">
          <h2 className="font-medium">Konu bazında görünürlük</h2>
          <p className="text-sm text-ink/60 mb-4">
            {ownSummary?.brand ?? "Markanız"} her prompt konusunda ne kadar görünüyor — hangi konularda görünmez
            olduğunuzu gösterir.
          </p>
          <div className="space-y-2">
            {topicBreakdown.map((t) => {
              const pct = Math.round(t.visibility * 100);
              return (
                <div key={t.topic} className="flex items-center gap-3 text-sm">
                  <div className="w-36 truncate text-ink/70">{t.topic}</div>
                  <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full rounded-full ${pct >= 50 ? "bg-seo" : pct >= 20 ? "bg-warn" : "bg-danger"}`}
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                  <div className="w-24 text-right text-ink/60 text-xs">
                    %{pct} ({t.mentionedCount}/{t.totalCount})
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {resultsTab === "prompts" && runs && runs.length > 0 && <PromptTags runs={runs} own={ownRef} rivals={competitorRefs} />}
      {resultsTab === "prompts" && runs && runs.length > 0 && !demoMode && <PromptSuggestions testAt={`${restoredAt}-${overviewKey}`} />}
      {resultsTab === "prompts" && runs && (
        <PromptResults
          prompts={groupRuns(runs, [brand.name, ...competitors.map((c) => c.name), ...(summaries ?? []).map((x) => x.brand)])}
          brandName={brand.name}
          runAt={restoredAt}
          domain={brand.domain}
        />
      )}


    </div>
  );
}
