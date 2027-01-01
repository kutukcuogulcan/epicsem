import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getBacklinkCache, getIntegration, latestSerpByKeywordId, listRankKeywords, setBacklinkCache } from "@/lib/db";
import { ahrefsFreeDR, rootHost } from "@/lib/backlinks";
import { intentOf } from "@/lib/keyword-research";
import { keywordDifficulty, serpDifficulty } from "@/lib/keyword-difficulty";

/**
 * Sıra Takibi KD sütunu. SerpApi'yi çağırmaz: son kontrolde kaydedilmiş ilk 10 + Ahrefs'in ücretsiz DR servisi (birim harcamaz).
 * DR'lar kullanıcı başına 30 gün saklanır. İlk 10 ya da Ahrefs anahtarı yoksa kelimeden hesaplanır.
 */
type DrCache = Record<string, { dr: number | null; at: number }>;
const MAX_AGE = 30 * 864e5;

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const [keywords, serps, ahrefsI] = await Promise.all([listRankKeywords(user.id), latestSerpByKeywordId(user.id), getIntegration(user.id, "ahrefs").catch(() => null)]);
  const apiKey = ahrefsI?.secrets.apiKey || process.env.AHREFS_API_KEY || null;

  const cache: DrCache = apiKey ? ((await getBacklinkCache<DrCache>(user.id, "kd-dr", 24 * 3650))?.data ?? {}) : {};
  if (apiKey) {
    const now = Date.now();
    for (const d of Object.keys(cache)) if (now - cache[d].at > MAX_AGE) delete cache[d];
    const need = [...new Set([...serps.values()].flatMap((s) => s.top.map((x) => rootHost(x.d))))].filter((d) => !cache[d]).slice(0, 1000);
    if (need.length) {
      try {
        const got = await ahrefsFreeDR(apiKey, need);
        for (const d of need) cache[d] = { dr: got[d] ?? null, at: now };
        await setBacklinkCache(user.id, "kd-dr", cache);
      } catch {
        // Ahrefs hatası (sınır, geçersiz anahtar): eldeki DR'larla devam; eksik kalan kelimeler kelimeden hesaplanır.
      }
    }
  }

  const dr = Object.fromEntries(Object.entries(cache).map(([d, v]) => [d, v.dr]));
  const kd: Record<number, { score: number; src: "serp" | "keyword" }> = {};
  for (const k of keywords) {
    const s = serps.get(k.id);
    const fromSerp = s ? serpDifficulty(s.top.map((x) => ({ p: x.p, d: rootHost(x.d) })), dr) : null;
    kd[k.id] = fromSerp != null ? { score: fromSerp, src: "serp" } : { score: keywordDifficulty(k.keyword, intentOf(k.keyword)), src: "keyword" };
  }
  return NextResponse.json({ kd });
}
