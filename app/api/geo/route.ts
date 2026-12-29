import { engineAllowed } from "@/lib/integrations";
import { GEO_TEST_MAX_PROMPTS } from "@/lib/prompt-line";
import { NextRequest, NextResponse } from "next/server";
import { recordCitationSamples } from "@/lib/citation-record";
import { z } from "zod";
import type { EngineId } from "@/types";
import {
  ALL_ENGINES,
  MIN_CHATS_FOR_RELIABLE_METRIC,
  computeShareOfVoice,
  computeSourceDistribution,
  computeUrlStats,
  runPromptAcrossEngines,
  summarizeByTopic,
  summarizeVisibility,
} from "@/lib/geo-engine";
import { configuredEngines, isDemoMode } from "@/lib/geo-providers";
import { getPreviousGeoRun, listGeoRunHistory, saveGeoRun } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { projectCountry } from "@/lib/project-context";
import { COUNTRIES, countryOf } from "@/lib/country";
import { readableZodError } from "@/lib/zod-error";
import { rateLimit, retryAfterSeconds } from "@/lib/rate-limit";
import { quotaExceededMessage, refundQuota, reserveQuota } from "@/lib/usage-guard";

const brandSchema = z.object({ name: z.string().min(1), domain: z.string().min(1) });
// Kendi marka: alt markalar (Pro Plan, Felix…) da anılma sayılır (lib/text-match brand.aliases).
const ownBrandSchema = brandSchema.extend({ aliases: z.array(z.string().min(2).max(60)).max(12).optional() });

const promptSchema = z.object({
  text: z.string().min(3),
  topic: z.string().min(1).max(60).default("Genel"),
});

const bodySchema = z.object({
  brand: ownBrandSchema,
  competitors: z.array(brandSchema).max(6).default([]),
  // Accepts either a plain string (legacy/simple callers, defaults to "Genel") or a
  // {text, topic} object — the /geo page parses "Konu: prompt metni" lines into the latter.
  prompts: z
    .array(z.union([z.string().min(3).transform((text) => ({ text, topic: "Genel" })), promptSchema]))
    .min(1)
    .max(GEO_TEST_MAX_PROMPTS),
  engines: z.array(z.enum(["openai", "anthropic", "google", "perplexity", "deepseek", "xai", "meta", "microsoft", "google_aio"])).default(ALL_ENGINES),
  /** Ölçüm ülkesi (ISO); verilmezse projenin "Pazar" ayarı. */
  country: z.enum(COUNTRIES.map((c) => c.iso) as [string, ...string[]]).optional(),
});

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });

  // GEO runs fan out to N prompts × M engines — each real (non-demo) run costs LLM
  // API spend, so this gets a tighter cap than a plain audit.
  const limitResult = rateLimit(`geo:${user.id}`, 15, 60 * 60 * 1000);
  if (!limitResult.allowed) {
    return NextResponse.json(
      { error: "Saatte en fazla 15 GEO testi yapılabilir. Biraz sonra tekrar dene." },
      { status: 429, headers: { "Retry-After": String(retryAfterSeconds(limitResult.resetAt)) } }
    );
  }

  let parsed;
  try {
    parsed = bodySchema.parse(await req.json());
  } catch (err) {
    return NextResponse.json({ error: readableZodError(err) }, { status: 400 });
  }

  const { brand, competitors, prompts } = parsed;
  const engines = await engineAllowed(user.id, parsed.engines);
  const country = parsed.country ? countryOf(parsed.country) : await projectCountry(user.id, brand.domain);
  const demoMode = isDemoMode();

  // Only gate/count when a real (billable) call is about to happen — demo mode costs
  // nothing, so it isn't metered. See lib/plans.ts for why there's no payment step here.
  const plannedQueries = prompts.length * configuredEngines(engines as EngineId[]).length;
  if (!demoMode) {
    const quota = await reserveQuota(user.id, "engineQueries", plannedQueries);
    if (!quota.allowed) {
      return NextResponse.json({ error: quotaExceededMessage("engineQueries", quota, plannedQueries) }, { status: 402 });
    }
  }

  let allRuns: Awaited<ReturnType<typeof runPromptAcrossEngines>>;
  try {
    allRuns = (
      await Promise.all(
        prompts.map((p) => runPromptAcrossEngines(p.text, brand, competitors, engines as EngineId[], p.topic, country))
      )
    ).flat();
  } catch (e) {
    if (!demoMode) await refundQuota(user.id, "engineQueries", plannedQueries);
    throw e;
  }
  if (!demoMode) await refundQuota(user.id, "engineQueries", plannedQueries - allRuns.length); // sadece gerçekten cevap gelen sorgular sayılır
  if (!demoMode) recordCitationSamples(allRuns);

  // Hangi motorlar çalışmadı? Müşteriye altyapı ayrıntısı (anahtar/kredi) verilmez; sahibi üst çubukta görür.
  const ENGINE_NAMES: Record<string, string> = { openai: "ChatGPT", anthropic: "Claude", google: "Gemini", perplexity: "Perplexity", deepseek: "DeepSeek", xai: "Grok", meta: "Meta AI", microsoft: "Copilot", google_aio: "Google AI Overviews" };
  const answered = new Set(allRuns.map((r) => r.engine));
  const live = configuredEngines(engines as EngineId[]);
  const engineNotes = demoMode
    ? []
    : [
        ...live.filter((e) => !answered.has(e)).map((e) => `${ENGINE_NAMES[e] ?? e} bu testte cevap vermedi; bu soruların kotası düşülmedi, bir sonraki testte yeniden denenir.`),
        ...live
          .filter((e) => answered.has(e))
          .map((e) => [e, allRuns.filter((r) => r.engine === e).length] as const)
          .filter(([, n]) => n < prompts.length)
          .map(([e, n]) => `${ENGINE_NAMES[e] ?? e} ${prompts.length} sorudan ${n} tanesine cevap verdi (o an yoğundu); eksik sorular bir sonraki testte yeniden sorulur.`),
      ];
  if (!demoMode && allRuns.length === 0) {
    return NextResponse.json({ error: "AI motorları şu an cevap vermiyor; kota düşülmedi. Birkaç dakika sonra tekrar dene." }, { status: 502 });
  }

  const allBrands = [brand, ...competitors];
  const summaries = computeShareOfVoice(summarizeVisibility(allRuns, allBrands))
    .sort((a, b) => b.visibility - a.visibility)
    .map((s, i) => ({ ...s, rank: i + 1 }));
  const sourceDistribution = computeSourceDistribution(allRuns, brand, competitors);
  const urlStats = computeUrlStats(allRuns, brand, competitors);
  const topicBreakdown = summarizeByTopic(allRuns);
  const brandedCount = allRuns.filter((r) => r.branded).length;
  const brandedSplit = {
    branded: brandedCount,
    discovery: allRuns.length - brandedCount,
  };

  let previousRun = null;
  let history: Awaited<ReturnType<typeof listGeoRunHistory>> = [];
  try {
    // Save first, then look up history — getPreviousGeoRun/listGeoRunHistory both read
    // from the table this just wrote to, so they must run after the insert.
    await saveGeoRun(user.id, { brandName: brand.name, brandDomain: brand.domain, demoMode, summaries, sourceDistribution, topicBreakdown, runs: allRuns, competitors, missingEngines: demoMode ? [] : live.filter((e) => !answered.has(e)) });
    // Karşılaştırma ve trend yalnızca aynı ülkede yapılan testlerle (DE testi TR trendine karışmasın).
    const prev = await getPreviousGeoRun(user.id, brand.domain);
    previousRun = prev?.country === country.iso ? prev : null;
    history = (await listGeoRunHistory(user.id, brand.domain, 40)).filter((h) => h.country === country.iso).slice(-20);
  } catch (dbErr) {
    console.error("geo history write failed:", dbErr);
  }

  return NextResponse.json({
    demoMode,
    runs: allRuns,
    summaries,
    sourceDistribution,
    urlStats,
    topicBreakdown,
    brandedSplit,
    previousRun,
    history,
    // Kart §10: below this many chats, metrics are too noisy to trust at face value.
    chatCount: allRuns.length,
    engineNotes,
    insufficientData: allRuns.length < MIN_CHATS_FOR_RELIABLE_METRIC,
    country: country.iso,
  });
}

/** GET /api/geo?domain=brand-domain.com — trend history for the /geo chart, without re-running a test. */
export async function GET(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });

  const domain = req.nextUrl.searchParams.get("domain");
  if (!domain) return NextResponse.json({ error: "domain query param is required" }, { status: 400 });

  const history = await listGeoRunHistory(user.id, domain, 20);
  return NextResponse.json({ history });
}
