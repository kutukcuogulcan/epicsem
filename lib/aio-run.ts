import { getAioCache, getLatestGeoRunFull, listAioResults, listActionItems, saveAioResult, setActionStatus, setAioCache, setEngineError, upsertActionItems } from "@/lib/db";
import { getActiveProject } from "@/lib/project-context";
import { aioActionItem, analyzeSerp, summarizeAio, fetchSerpApi, type AioResult, type ParsedSerp } from "@/lib/aio";
import { serpKeyFor, sharedCloro } from "@/lib/integrations";
import { cloroSerp } from "@/lib/cloro";
import { countryOf, type Country } from "@/lib/country";
import { refundQuota, reserveQuota } from "@/lib/usage-guard";

/** Google AI Özeti ölçülebilir mi: cloro ya da kullanıcının SerpApi anahtarı. */
export const aioReady = async (userId: number) => (await sharedCloro(userId)) || !!(await serpKeyFor(userId));

/** SerpApi: Google sonucu; AI özeti ayrı yükleniyorsa page_token ile hemen ikinci istek (token ~1 dk geçerli). */
/** ISO hafta: aynı kelime aynı hafta içinde bir kez çekilir. */
function isoWeek(d = new Date()): string {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return `${t.getUTCFullYear()}-W${String(Math.ceil(((t.getTime() - y.getTime()) / 864e5 + 1) / 7)).padStart(2, "0")}`;
}

/**
 * Bir kelimenin Google sonucu (AI özeti dahil). Önce ortak önbellek (aynı hafta, aynı kelime + ülke); yoksa cloro, o da yoksa SerpApi.
 */
export async function fetchSerp(keyword: string, c: Country, serpKey?: string | null, cloro = false): Promise<{ parsed: ParsedSerp; fresh: boolean }> {
  const key = `${keyword.toLocaleLowerCase("tr").trim()}|${c.location}|${c.language}|desktop|${isoWeek()}`;
  const hit = await getAioCache<ParsedSerp>(key, 8 * 24);
  if (hit) return { parsed: hit, fresh: false };
  if (cloro) {
    const parsed = await cloroSerp(keyword, c);
    await setAioCache(key, parsed);
    // Eski sağlayıcının (doğrulanmamış DataForSEO) uyarısı da kalksın: AI özeti artık cloro'dan ölçülüyor.
    for (const e of ["cloro", "dataforseo"]) await setEngineError(e, null).catch(() => undefined);
    return { parsed, fresh: true };
  }
  if (serpKey) {
    const parsed = await fetchSerpApi(keyword, c, serpKey);
    await setAioCache(key, parsed);
    await setEngineError("serpapi", null).catch(() => undefined);
    return { parsed, fresh: true };
  }
  throw new Error("Google sonuç kaynağı yok: cloro ya da SerpApi gerekli.");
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
  const [serpKey, cloro] = await Promise.all([serpKeyFor(userId), sharedCloro(userId)]);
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
          const { parsed, fresh } = await fetchSerp(kw, country, serpKey, cloro);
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
          if (msg.startsWith("SerpApi") || msg.startsWith("cloro")) {
            await setEngineError(msg.startsWith("SerpApi") ? "serpapi" : "cloro", msg).catch(() => undefined);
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
