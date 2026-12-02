import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getGeoOpportunities, getLatestGeoRunFull, saveGeoOpportunities } from "@/lib/db";
import { getActiveProject } from "@/lib/project-context";
import { QuotaError, runSmallAiJson } from "@/lib/ai-small";
import { rateLimit } from "@/lib/rate-limit";
import { parsePerception, perceptionPrompt, pickAnswers, probePrompt, type PerceptionAnswer, type PerceptionAi } from "@/lib/perception-ai";
import { PROVIDERS } from "@/lib/geo-providers";
import { refundQuota, reserveQuota } from "@/lib/usage-guard";
import type { EngineId } from "@/types";

export const maxDuration = 120;
const keyOf = (at: string) => `perception7:${at}`; // 7: çekince sıklığı, çekinceler önce

async function latest(userId: number) {
  const p = await getActiveProject(userId);
  const geo = p ? ((await getLatestGeoRunFull(userId, p.domain)) ?? (await getLatestGeoRunFull(userId, `www.${p.domain}`))) : await getLatestGeoRunFull(userId);
  if (!geo) return null;
  const rivals = (p?.competitors.length ? p.competitors : geo.competitors).map((c) => c.name).slice(0, 6);
  return { geo, own: geo.brand.name, rivals, aliases: p?.aliases ?? [] };
}

/** GET — son test için kayıtlı AI algı analizi (yoksa null). POST — üret ve kaydet (1 AI sorgusu, test başına bir kez). */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const l = await latest(user.id);
  if (!l) return NextResponse.json({ perception: null });
  return NextResponse.json({ perception: await getGeoOpportunities<PerceptionAi>(user.id, l.geo.brand.domain, keyOf(l.geo.createdAt)), createdAt: l.geo.createdAt });
}

export async function POST() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  if (!rateLimit(`perception-ai:${user.id}`, 10, 60 * 60 * 1000).allowed) return NextResponse.json({ error: "Saatte en fazla 10 analiz yapılabilir." }, { status: 429 });
  const l = await latest(user.id);
  if (!l) return NextResponse.json({ error: "Önce bir GEO testi çalıştır." }, { status: 400 });
  const cached = await getGeoOpportunities<PerceptionAi>(user.id, l.geo.brand.domain, keyOf(l.geo.createdAt));
  if (cached) return NextResponse.json({ perception: cached });
  const brands = [l.own, ...l.rivals];
  // Testteki motorlardan en fazla 2'sine markalı soru (gerçek, aramalı cevap); başarısız olan atlanır, kotası iade edilir.
  const engines = [...new Set(l.geo.runs.map((r) => r.engine as EngineId))].filter((e) => PROVIDERS[e]?.isConfigured()).slice(0, 2);
  const q = probePrompt(l.own);
  const probes = (
    await Promise.all(
      engines.map(async (e): Promise<PerceptionAnswer | null> => {
        if (!(await reserveQuota(user.id, "engineQueries", 1)).allowed) return null;
        try {
          const r = await PROVIDERS[e].run(q, { search: true });
          return { engine: e, prompt: q, text: r.text, sources: [...new Set((r.sources ?? []).map((u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } }).filter(Boolean))] };
        } catch (err) {
          await refundQuota(user.id, "engineQueries", 1);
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
  if (!answers.length) return NextResponse.json({ error: "Bu testte takip edilen markaların geçtiği cevap yok." }, { status: 400 });
  try {
    const raw = await runSmallAiJson(user.id, perceptionPrompt(l.own, l.rivals, answers, l.aliases));
    const perception = parsePerception(raw, answers, brands, l.aliases);
    const count = (x: unknown) => (Array.isArray(x) ? x.length : 0);
    console.log(`[perception-ai] markalı cevap: ${probes.length}/${engines.length}; AI: ${count(raw.attributes)} konu / ${(Array.isArray(raw.attributes) ? raw.attributes : []).reduce((n: number, a: { brands?: unknown }) => n + count(a?.brands), 0)} hücre / ${count(raw.objections)} çekince → doğrulanan: ${perception.attributes.length} konu / ${perception.attributes.reduce((n, a) => n + a.brands.length, 0)} hücre / ${perception.objections.length} çekince`);
    await saveGeoOpportunities(user.id, l.geo.brand.domain, keyOf(l.geo.createdAt), perception);
    return NextResponse.json({ perception });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Analiz yapılamadı" }, { status: e instanceof QuotaError ? 402 : 500 });
  }
}
