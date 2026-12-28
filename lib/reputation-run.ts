import type { EngineId } from "@/types";
import { listProspectScans, saveProspectScan } from "@/lib/db";
import { ALL_ENGINES, runPromptAcrossEngines } from "@/lib/geo-engine";
import { configuredEngines, isDemoMode } from "@/lib/geo-providers";
import { countryOf } from "@/lib/country";
import type { ActiveProject } from "@/lib/project-context";
import { reputationQuestions } from "@/lib/reputation";
import { quotaExceededMessage, refundQuota, reserveQuota } from "@/lib/usage-guard";

const fail = (message: string, status: number) => Object.assign(new Error(message), { status });

/** Bir proje için itibar taraması: sorular × motorlar, kota ayrılır, cevap gelmeyen iade edilir. Hata status taşır. */
export async function runReputationScan(userId: number, p: Pick<ActiveProject, "name" | "domain" | "aliases" | "settings">): Promise<number> {
  if (isDemoMode()) throw fail("İtibar taraması yalnız gerçek ölçümle çalışır; şu an AI motoru bağlı değil.", 400);
  const brand = { name: p.name, domain: p.domain, aliases: p.aliases };
  const questions = reputationQuestions(p.name);
  const engines = configuredEngines(ALL_ENGINES.filter((e) => e !== "meta" && e !== "microsoft" && e !== "google_aio") as EngineId[]);
  const planned = questions.length * engines.length;
  if (!planned) throw fail("Şu an ölçüm yapabilecek AI motoru yok.", 503);
  const quota = await reserveQuota(userId, "engineQueries", planned);
  if (!quota.allowed) throw fail(quotaExceededMessage("engineQueries", quota, planned), 402);

  const country = countryOf(p.settings?.country);
  let runs;
  try {
    runs = (await Promise.all(questions.map((q) => runPromptAcrossEngines(q, brand, [], engines, "İtibar", country)))).flat();
  } catch (e) {
    await refundQuota(userId, "engineQueries", planned);
    throw e;
  }
  await refundQuota(userId, "engineQueries", planned - runs.length);
  if (!runs.length) throw fail("AI motorları şu an cevap vermiyor; kota düşülmedi. Birkaç dakika sonra tekrar dene.", 502);
  return saveProspectScan(userId, { kind: "itibar", title: p.name, country: country.iso, questions, firms: [brand], runs });
}

/** Bu alan adının itibar taramaları, yeniden eskiye. */
export async function reputationScansFor(userId: number, domain: string) {
  return (await listProspectScans(userId, "itibar")).filter((s) => s.firms[0]?.domain === domain);
}
