import { getAioCache, getLatestGeoRunFull, listAioResults, listActionItems, saveAioResult, setActionStatus, setAioCache, setEngineError, upsertActionItems } from "@/lib/db";
import { getActiveProject } from "@/lib/project-context";
import { aioActionItem, analyzeSerp, summarizeAio, parseSerp, parseSerpApi, serpRequest, type AioResult, type ParsedSerp } from "@/lib/aio";
import { serpKeyFor } from "@/lib/integrations";
import { countryOf, type Country } from "@/lib/country";
import { refundQuota, reserveQuota } from "@/lib/usage-guard";

/** DataForSEO hesabı tanımlı mı (Render: DATAFORSEO_LOGIN / DATAFORSEO_PASSWORD). */
export const dataForSeoReady = () => !!(process.env.DATAFORSEO_LOGIN && process.env.DATAFORSEO_PASSWORD);

/** Google AI Özeti ölçülebilir mi: DataForSEO ya da kullanıcının SerpApi anahtarı. */
export const aioReady = async (userId: number) => dataForSeoReady() || !!(await serpKeyFor(userId));

/** SerpApi: Google sonucu; AI özeti ayrı yükleniyorsa page_token ile hemen ikinci istek (token ~1 dk geçerli). */
async function fetchSerpApi(keyword: string, c: Country, key: string): Promise<ParsedSerp> {
  const get = async (p: Record<string, string>) => {
    const r = await fetch(`https://serpapi.com/search.json?${new URLSearchParams({ ...p, api_key: key })}`, { signal: AbortSignal.timeout(60_000) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.error) throw new Error(`SerpApi: ${j.error ?? `HTTP ${r.status}`}`);
    return j;
  };
  const gl = c.iso.toLowerCase();
  const j = await get({ engine: "google", q: keyword, gl, hl: c.language, num: "20", google_domain: gl === "tr" ? "google.com.tr" : "google.com" });
  const token = j.ai_overview?.page_token;
  const overview = token && !j.ai_overview?.text_blocks ? await get({ engine: "google_ai_overview", page_token: token }).catch(() => undefined) : undefined;
  return parseSerpApi(j, overview);
}

/** ISO hafta: aynı kelime aynı hafta içinde bir kez çekilir. */
function isoWeek(d = new Date()): string {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return `${t.getUTCFullYear()}-W${String(Math.ceil(((t.getTime() - y.getTime()) / 864e5 + 1) / 7)).padStart(2, "0")}`;
}

/**
 * Bir kelimenin Google sonucu (AI özeti dahil). Önce ortak önbellek (aynı hafta, aynı kelime + ülke); yoksa DataForSEO.
 * shortcut: canlı mod ($0,002 + AI özeti $0,002 / sorgu); hacim büyüyünce sıralı kuyruk (task_post/task_get, $0,0006) ile ucuzlat.
 */
export async function fetchSerp(keyword: string, c: Country, serpKey?: string | null): Promise<{ parsed: ParsedSerp; fresh: boolean }> {
  const key = `${keyword.toLocaleLowerCase("tr").trim()}|${c.location}|${c.language}|desktop|${isoWeek()}`;
  const hit = await getAioCache<ParsedSerp>(key, 8 * 24);
  if (hit) return { parsed: hit, fresh: false };
  if (serpKey) { // SerpApi önce: DataForSEO hesabı tanımlı ama doğrulanmamış olabilir
    const parsed = await fetchSerpApi(keyword, c, serpKey);
    await setAioCache(key, parsed);
    await setEngineError("serpapi", null).catch(() => undefined);
    return { parsed, fresh: true };
  }
  const auth = Buffer.from(`${process.env.DATAFORSEO_LOGIN}:${process.env.DATAFORSEO_PASSWORD}`).toString("base64");
  const r = await fetch("https://api.dataforseo.com/v3/serp/google/organic/live/advanced", {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: JSON.stringify(serpRequest(keyword, { location: c.location, language: c.language })),
    signal: AbortSignal.timeout(90_000),
  });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 || j.status_code === 40100) throw new Error("DataForSEO giriş bilgileri hatalı (DATAFORSEO_LOGIN / DATAFORSEO_PASSWORD).");
  if (j.status_code === 40200 || j.tasks?.[0]?.status_code === 40200) throw new Error("DataForSEO bakiyesi yetersiz.");
  const task = j.tasks?.[0];
  if (!r.ok || j.status_code !== 20000 || task?.status_code !== 20000) throw new Error(`DataForSEO: ${task?.status_message ?? j.status_message ?? `HTTP ${r.status}`}`);
  const parsed = parseSerp(task.result?.[0]);
  await setAioCache(key, parsed);
  await setEngineError("dataforseo", null).catch(() => undefined);
  return { parsed, fresh: true };
}

/** Projenin takip edilen kelimelerini ölçer; kota yalnızca gerçekten çekilen (önbellekte olmayan) sorgudan düşer. */
export async function runAio(userId: number, domain?: string): Promise<{ results: AioResult[]; errors: string[]; stoppedForQuota: boolean }> {
  const p = await getActiveProject(userId, domain);
  if (!p) throw new Error("Önce bir proje seç.");
  const keywords = (p.settings?.aioKeywords ?? []).slice(0, 1000);
  const country = countryOf(p.settings?.country);
  const own = { names: [p.name, ...(p.aliases ?? [])], domain: p.domain };
  const rivals = p.competitors.map((c) => ({ name: c.name, domain: c.domain }));
  const results: AioResult[] = [];
  const errors: string[] = [];
  let stoppedForQuota = false;
  const serpKey = await serpKeyFor(userId);
  // Aynı anda en fazla 4 sorgu.
  const queue = [...keywords];
  await Promise.all(
    Array.from({ length: Math.min(4, queue.length) }, async () => {
      for (let kw = queue.shift(); kw && !stoppedForQuota; kw = queue.shift()) {
        let reserved = false;
        try {
          // Önbellekte yoksa önce kota ayır; önbellekten gelirse iade.
          const q = await reserveQuota(userId, "serpQueries", 1);
          if (!q.allowed) {
            stoppedForQuota = true;
            break;
          }
          reserved = true;
          const { parsed, fresh } = await fetchSerp(kw, country, serpKey);
          if (!fresh) {
            await refundQuota(userId, "serpQueries", 1);
            reserved = false;
          }
          const res = analyzeSerp(kw, parsed, own, rivals);
          await saveAioResult(userId, p.domain, kw, res);
          results.push(res);
        } catch (e) {
          if (reserved) await refundQuota(userId, "serpQueries", 1).catch(() => undefined);
          const msg = e instanceof Error ? e.message : "hata";
          // Sağlayıcı hatası (bakiye, hesap, giriş) müşteriye gösterilmez; sahibin üst çubuğuna düşer, ölçüm durur.
          if (msg.startsWith("DataForSEO") || msg.startsWith("SerpApi")) {
            await setEngineError(msg.startsWith("SerpApi") ? "serpapi" : "dataforseo", msg).catch(() => undefined);
            errors.push(`${kw}: Google AI özeti şu an ölçülemiyor, ekibimiz haberdar.`);
            queue.length = 0;
            break;
          }
          errors.push(`${kw}: ${msg}`);
        }
      }
    })
  );
  // Kaynak olmadığın kelimeler yapılacaklar listesine düşer (aynı anahtar tekrar eklenmez).
  const items = results.map(aioActionItem).filter((x): x is NonNullable<typeof x> => x != null);
  if (items.length) await upsertActionItems(userId, p.domain, items).catch((e) => console.error("[aio] işler kaydedilemedi", e));
  // Artık kaynak gösterildiğin kelimenin açık işi kendiliğinden "yapıldı" olur.
  const cited = new Set(results.filter((r) => r.ownRef != null).map((r) => `aio ${r.keyword}`.slice(0, 200)));
  if (cited.size)
    for (const it of await listActionItems(userId, p.domain).catch(() => []))
      if (it.status === "open" && cited.has(it.key)) await setActionStatus(userId, it.id, "done", null).catch(() => undefined);
  return { results, errors, stoppedForQuota };
}

/** Kelime önerileri: son GEO testindeki konular (projenin kendi soruları). */
export async function suggestAioKeywords(userId: number, domain: string): Promise<string[]> {
  const geo = await getLatestGeoRunFull(userId, domain).catch(() => null);
  return [...new Set((geo?.runs ?? []).map((r) => String(r.topic ?? "").trim().toLocaleLowerCase("tr")).filter((t) => t && t !== "genel"))].slice(0, 30);
}

export type AioReport = { summary: ReturnType<typeof summarizeAio>; rows: Pick<AioResult, "keyword" | "hasAio" | "mentioned" | "ownRef" | "ownRank" | "rivalRefs">[] };

/** Rapora giren Google AI Özeti bölümü (son ölçüm); ölçüm yoksa null. */
export async function aioReport(userId: number, domain: string): Promise<AioReport | null> {
  const latest = (await listAioResults<AioResult>(userId, domain).catch(() => [])).map((x) => x.latest);
  if (!latest.length) return null;
  return { summary: summarizeAio(latest), rows: latest.map(({ keyword, hasAio, mentioned, ownRef, ownRank, rivalRefs }) => ({ keyword, hasAio, mentioned, ownRef, ownRank, rivalRefs })) };
}
