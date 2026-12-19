import { NextRequest, NextResponse } from "next/server";
import { trackFreeTool } from "@/lib/free-track";
import { z } from "zod";
import { blockedReason, safeFetch, UnsafeUrlError } from "@/lib/safe-fetch";
import { checkMeta } from "@/lib/meta-check";
import { getClientIp, retryAfterSeconds } from "@/lib/rate-limit";
import { rateLimitShared } from "@/lib/rate-limit-db";
import { isOwnerViewer } from "@/lib/auth";

export const maxDuration = 30;

const schema = z.object({ url: z.string().trim().min(4).max(500) });

/** POST /api/free-meta — giriş gerektirmeyen meta etiket kontrolü (tek sayfa, AI kullanmaz). IP başına saatte 10. */
export async function POST(req: NextRequest) {
  const b = schema.safeParse(await req.json().catch(() => null));
  let u: URL;
  try {
    if (!b.success) throw new Error();
    u = new URL(/^https?:\/\//i.test(b.data.url) ? b.data.url : `https://${b.data.url}`);
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname) || u.port) throw new Error();
  } catch {
    return NextResponse.json({ error: "Geçerli bir sayfa adresi yaz (ör. siteniz.com/urun)." }, { status: 400 });
  }
  const lim = (await isOwnerViewer()) ? { allowed: true, resetAt: 0 } : await rateLimitShared(`free-meta:${getClientIp(req)}`, 10, 60 * 60 * 1000);
  if (!lim.allowed) return NextResponse.json({ error: "Saatte en fazla 10 kontrol yapılabilir. Ücretsiz hesapla tüm siteni tarayabilirsin." }, { status: 429, headers: { "Retry-After": String(retryAfterSeconds(lim.resetAt)) } });

  try {
    const res = await safeFetch(u, { headers: { "User-Agent": "Mozilla/5.0 (compatible; EpicsemBot/1.0)", Accept: "text/html" } }, { timeoutMs: 15_000, maxBytes: 5_000_000 });
    const blocked = blockedReason(res);
    if (blocked) return NextResponse.json({ error: blocked }, { status: 502 });
    if (!res.ok) return NextResponse.json({ error: `Sayfa HTTP ${res.status} döndürdü. Adresi kontrol et.` }, { status: 502 });
    if (!/html/i.test(res.headers.get("content-type") ?? "html")) return NextResponse.json({ error: "Bu adres bir HTML sayfası değil." }, { status: 400 });
    return trackFreeTool(req, NextResponse.json({ result: checkMeta(await res.text(), res.url || u.toString()) }), "meta");
  } catch (e) {
    if (e instanceof UnsafeUrlError) return NextResponse.json({ error: e.message }, { status: 400 });
    return NextResponse.json({ error: "Sayfa açılamadı (zaman aşımı ya da bağlantı hatası). Birazdan tekrar dene." }, { status: 502 });
  }
}
