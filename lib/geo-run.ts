import { engineAllowed } from "@/lib/integrations";
import type { EngineId } from "@/types";
import { recordCitationSamples } from "@/lib/citation-record";
import { computeShareOfVoice, computeSourceDistribution, computeUrlStats, lastEngineError, runPromptAcrossEngines, summarizeByTopic, summarizeVisibility } from "@/lib/geo-engine";
import { isDemoMode, configuredEngines } from "@/lib/geo-providers";
import { saveGeoRun, setEngineError } from "@/lib/db";
import { projectCountry } from "@/lib/project-context";
import type { Country } from "@/lib/country";
import { quotaExceededMessage, refundQuota, reserveQuota } from "@/lib/usage-guard";

export interface GeoRunInput {
  brand: { name: string; domain: string };
  competitors: { name: string; domain: string }[];
  prompts: { text: string; topic: string }[];
  engines: EngineId[];
  /** Ölçüm ülkesi; yoksa projenin "Pazar" ayarı. */
  country?: Country;
}

/**
 * Tek bir GEO testini çalıştırır ve kaydeder (kota kontrolü dahil). /api/geo ve zamanlanmış
 * Marka Monitörü çalıştırmaları aynı fonksiyonu kullanır.
 */
export async function executeGeoRun(userId: number, input: GeoRunInput) {
  const { brand, competitors, prompts } = input;
  const engines = await engineAllowed(userId, input.engines);
  const country = input.country ?? (await projectCountry(userId, brand.domain));
  const demoMode = isDemoMode();
  const planned = prompts.length * configuredEngines(engines).length;
  if (!demoMode) {
    const quota = await reserveQuota(userId, "engineQueries", planned);
    if (!quota.allowed) {
      const err = new Error(quotaExceededMessage("engineQueries", quota, planned)) as Error & { status?: number };
      err.status = 402;
      throw err;
    }
  }
  let allRuns: Awaited<ReturnType<typeof runPromptAcrossEngines>>;
  try {
    // 10'arlı gruplar: 150-300 soruluk izleme setinde sağlayıcı hız sınırına takılmasın.
    allRuns = [];
    for (let i = 0; i < prompts.length; i += 10)
      allRuns.push(...(await Promise.all(prompts.slice(i, i + 10).map((p) => runPromptAcrossEngines(p.text, brand, competitors, engines, p.topic, country)))).flat());
  } catch (e) {
    if (!demoMode) await refundQuota(userId, "engineQueries", planned);
    throw e;
  }
  for (const [e, msg] of lastEngineError) await setEngineError(e, msg).catch(() => undefined);
  if (!demoMode) recordCitationSamples(allRuns);
  if (!demoMode) await refundQuota(userId, "engineQueries", planned - allRuns.length); // sadece gerçekten cevap gelen sorgular sayılır

  const allBrands = [brand, ...competitors];
  const summaries = computeShareOfVoice(summarizeVisibility(allRuns, allBrands))
    .sort((a, b) => b.visibility - a.visibility)
    .map((s, i) => ({ ...s, rank: i + 1 }));
  const sourceDistribution = computeSourceDistribution(allRuns, brand, competitors);
  const urlStats = computeUrlStats(allRuns, brand, competitors);
  const topicBreakdown = summarizeByTopic(allRuns);
  await saveGeoRun(userId, { brandName: brand.name, brandDomain: brand.domain, demoMode, summaries, sourceDistribution, topicBreakdown, runs: allRuns, competitors, missingEngines: demoMode ? [] : configuredEngines(engines).filter((e) => !allRuns.some((r) => r.engine === e)) });
  return { demoMode, allRuns, summaries, sourceDistribution, urlStats, topicBreakdown };
}
