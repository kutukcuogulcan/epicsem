import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { trackFreeTool } from "@/lib/free-track";
import { PSI_QUOTA_MSG, runPageSpeed } from "@/lib/pagespeed";
import { getClientIp, retryAfterSeconds } from "@/lib/rate-limit";
import { rateLimitShared } from "@/lib/rate-limit-db";
import { isOwnerViewer } from "@/lib/auth";
import { getAppOwnerId, getIntegration } from "@/lib/db";

export const maxDuration = 90;

const schema = z.object({ url: z.string().trim().min(4).max(500), strategy: z.enum(["mobile", "desktop"]).default("mobile") });
// shortcut: süreç içi 6 saatlik önbellek (aynı sayfa tekrar sorulunca Google kotası harcanmasın); çok sunuculu olunca veritabanına taşı.
const cache = new Map<string, { at: number; body: unknown }>();
let quotaUntil = 0;

/** POST /api/free-speed — giriş gerektirmeyen site hızı (Core Web Vitals) kontrolü; Google PageSpeed Insights. IP başına saatte 5, toplam günde 400; sahip sınırsız. */
export async function POST(req: NextRequest) {
  const b = schema.safeParse(await req.json().catch(() => null));
  let u: URL;
  try {
    if (!b.success) throw new Error();
    u = new URL(/^https?:\/\//i.test(b.data.url) ? b.data.url : `https://${b.data.url}`);
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname) || u.port) throw new Error();
  } catch {
    return NextResponse.json({ error: "Geçerli bir sayfa adresi yaz (ör. siteniz.com)." }, { status: 400 });
  }
  const strategy = b.data.strategy;
  const key = `${strategy}|${u.toString()}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 6 * 3600_000) return trackFreeTool(req, NextResponse.json({ result: hit.body, cached: true }), "hiz");

  const owner = await isOwnerViewer();
  const lim = owner ? { allowed: true, resetAt: 0 } : await rateLimitShared(`free-speed:${getClientIp(req)}`, 5, 60 * 60 * 1000);
  if (!lim.allowed) return NextResponse.json({ error: "Saatte en fazla 5 ölçüm yapılabilir." }, { status: 429, headers: { "Retry-After": String(retryAfterSeconds(lim.resetAt)) } });
  const all = owner ? { allowed: true } : await rateLimitShared("free-speed:all", 400, 24 * 3600 * 1000);
  if (!all.allowed || Date.now() < quotaUntil) return NextResponse.json({ error: "Bugünkü ücretsiz ölçüm hakkı doldu. Yarın tekrar dene ya da ücretsiz hesap aç." }, { status: 429 });

  try {
    // Anahtar: GOOGLE_PSI_API_KEY (runPageSpeed okur) yoksa sahibin Entegrasyonlar'a eklediği Google PageSpeed anahtarı.
    const ownerId = process.env.GOOGLE_PSI_API_KEY ? null : await getAppOwnerId().catch(() => null);
    const apiKey = ownerId ? ((await getIntegration(ownerId, "google_psi").catch(() => null))?.secrets.apiKey ?? null) : null;
    const body = await runPageSpeed(u.toString(), { strategy, apiKey });
    if (cache.size > 1000) cache.clear();
    cache.set(key, { at: Date.now(), body });
    return trackFreeTool(req, NextResponse.json({ result: body }), "hiz");
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    if (msg === PSI_QUOTA_MSG) {
      quotaUntil = Date.now() + 3600_000; // dolu kotayı her istekte yeniden zorlamayalım
      return NextResponse.json({ error: "Google ölçüm kotası şu an dolu. Bir saat sonra tekrar dene." }, { status: 429 });
    }
    return NextResponse.json({ error: "Sayfa ölçülemedi. Adresin açıldığından emin ol; Google bazen yavaş ya da korumalı sayfaları ölçemez." }, { status: 502 });
  }
}
