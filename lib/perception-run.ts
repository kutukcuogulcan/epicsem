import { getGeoOpportunities, getLatestGeoRunFull, saveGeoOpportunities } from "@/lib/db";
import { getActiveProject } from "@/lib/project-context";
import { runSmallAiJson } from "@/lib/ai-small";
import { parsePerception, perceptionPrompt, pickAnswers, probePrompt, type PerceptionAnswer, type PerceptionAi } from "@/lib/perception-ai";
import { PROVIDERS } from "@/lib/geo-providers";
import { refundQuota, reserveQuota } from "@/lib/usage-guard";
import type { EngineId } from "@/types";

export const perceptionKey = (at: string) => `perception9:${at}`; // 9: nötr ayrımı

/** Projenin (verilmezse aktif projenin) son GEO testi + rakipler ve alt markalar. */
export async function latestForPerception(userId: number, domain?: string) {
  const p = await getActiveProject(userId, domain);
  const geo = p ? ((await getLatestGeoRunFull(userId, p.domain)) ?? (await getLatestGeoRunFull(userId, `www.${p.domain}`))) : await getLatestGeoRunFull(userId, domain);
  if (!geo) return null;
  const rivals = (p?.competitors.length ? p.competitors : geo.competitors).map((c) => c.name).slice(0, 6);
  return { geo, own: geo.brand.name, rivals, aliases: p?.aliases ?? [] };
}

/**
 * Marka algısı (konu puanları + çekinceler): test başına bir kez üretilir ve kaydedilir; kayıt varsa onu döndürür.
 * Testteki en fazla 2 motora markalı artı/eksi sorusu (gerçek cevap) + 1 AI analizi. Cevaplarda marka yoksa null.
 */
export async function generatePerception(userId: number, domain?: string): Promise<PerceptionAi | null> {
  const l = await latestForPerception(userId, domain);
  if (!l) return null;
  const cached = await getGeoOpportunities<PerceptionAi>(userId, l.geo.brand.domain, perceptionKey(l.geo.createdAt));
  if (cached) return cached;
  const brands = [l.own, ...l.rivals];
  const engines = [...new Set(l.geo.runs.map((r) => r.engine as EngineId))].filter((e) => PROVIDERS[e]?.isConfigured()).slice(0, 2);
  const q = probePrompt(l.own);
  const probes = (
    await Promise.all(
      engines.map(async (e): Promise<PerceptionAnswer | null> => {
        if (!(await reserveQuota(userId, "engineQueries", 1)).allowed) return null;
        try {
          const r = await PROVIDERS[e].run(q, { search: true });
          return { engine: e, prompt: q, text: r.text, sources: [...new Set((r.sources ?? []).map((u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } }).filter(Boolean))] };
        } catch (err) {
          await refundQuota(userId, "engineQueries", 1);
          console.error(`[perception-ai] ${e} markalı soru başarısız:`, err instanceof Error ? err.message : err);
          return null;
        }
      })
    )
  ).filter((x): x is PerceptionAnswer => x != null);
  const names = [...brands, ...l.aliases];
  const answers = [
    ...pickAnswers(probes, names, 2, 3500), // eksiler/şikâyetler cevabın sonunda; kesilmesin
    ...pickAnswers(l.geo.runs.map((r) => ({ engine: r.engine, prompt: r.promptText, text: r.responseText ?? "", sources: [...new Set((r.citations ?? []).map((c) => c.domain))] })), names),
  ];
  if (!answers.length) return null;
  const raw = await runSmallAiJson(userId, perceptionPrompt(l.own, l.rivals, answers, l.aliases));
  const perception = parsePerception(raw, answers, brands, l.aliases);
  const count = (x: unknown) => (Array.isArray(x) ? x.length : 0);
  console.log(`[perception-ai] markalı cevap: ${probes.length}/${engines.length}; AI: ${count(raw.attributes)} konu / ${count(raw.objections)} çekince → doğrulanan: ${perception.attributes.length} konu / ${perception.objections.length} çekince`);
  await saveGeoOpportunities(userId, l.geo.brand.domain, perceptionKey(l.geo.createdAt), perception);
  return perception;
}
