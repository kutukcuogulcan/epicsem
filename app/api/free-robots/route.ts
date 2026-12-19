import { NextRequest, NextResponse } from "next/server";
import { trackFreeTool } from "@/lib/free-track";
import { z } from "zod";
import { blockedReason, safeFetch, UnsafeUrlError } from "@/lib/safe-fetch";
import { checkRobots, type RobotsCheck } from "@/lib/robots-check";
import { getClientIp, retryAfterSeconds } from "@/lib/rate-limit";
import { rateLimitShared } from "@/lib/rate-limit-db";
import { isOwnerViewer } from "@/lib/auth";

export const maxDuration = 30;

export type FreeRobotsResult = RobotsCheck & { host: string; robotsUrl: string; llmsTxt: boolean };

const schema = z.object({ url: z.string().trim().min(4).max(500) });
const UA = { "User-Agent": "Mozilla/5.0 (compatible; EpicsemBot/1.0)" };

/** POST /api/free-robots — giriş gerektirmeyen robots.txt / AI botu erişim kontrolü (AI kullanmaz). IP başına saatte 10; sahip sınırsız. */
export async function POST(req: NextRequest) {
  const b = schema.safeParse(await req.json().catch(() => null));
  let u: URL;
  try {
    if (!b.success) throw new Error();
    u = new URL(/^https?:\/\//i.test(b.data.url) ? b.data.url : `https://${b.data.url}`);
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname) || u.port) throw new Error();
  } catch {
    return NextResponse.json({ error: "Geçerli bir site adresi yaz (ör. siteniz.com)." }, { status: 400 });
  }
  const lim = (await isOwnerViewer()) ? { allowed: true, resetAt: 0 } : await rateLimitShared(`free-robots:${getClientIp(req)}`, 10, 60 * 60 * 1000);
  if (!lim.allowed) return NextResponse.json({ error: "Saatte en fazla 10 kontrol yapılabilir." }, { status: 429, headers: { "Retry-After": String(retryAfterSeconds(lim.resetAt)) } });

  const robotsUrl = `${u.origin}/robots.txt`;
  try {
    const [res, llms] = await Promise.all([
      safeFetch(robotsUrl, { headers: UA }, { timeoutMs: 12_000, maxBytes: 1_000_000 }),
      safeFetch(`${u.origin}/llms.txt`, { headers: UA }, { timeoutMs: 8_000, maxBytes: 500_000 }).catch(() => null),
    ]);
    const blocked = blockedReason(res);
    if (blocked) return NextResponse.json({ error: blocked }, { status: 502 });
    if (!res.ok && res.status !== 404 && res.status !== 410) return NextResponse.json({ error: `robots.txt HTTP ${res.status} döndürdü; sunucu hatası botları da durdurabilir.` }, { status: 502 });
    const text = res.ok ? await res.text() : null;
    // Bazı siteler robots.txt yerine HTML sayfa döndürür: dosya yok sayılır.
    const real = text && !/^\s*</.test(text) ? text : null;
    const llmsTxt = !!llms?.ok && !/^\s*</.test(await llms.text());
    const result: FreeRobotsResult = { ...checkRobots(real, u.pathname || "/"), host: u.hostname.replace(/^www\./, ""), robotsUrl, llmsTxt };
    return trackFreeTool(req, NextResponse.json({ result }), "robots");
  } catch (e) {
    if (e instanceof UnsafeUrlError) return NextResponse.json({ error: e.message }, { status: 400 });
    return NextResponse.json({ error: "Site açılamadı (zaman aşımı ya da bağlantı hatası). Birazdan tekrar dene." }, { status: 502 });
  }
}
