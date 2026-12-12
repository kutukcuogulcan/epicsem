import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { rateLimit, retryAfterSeconds } from "@/lib/rate-limit";
import { getIntegration } from "@/lib/db";
import { PSI_QUOTA_MSG, runPageSpeed } from "@/lib/pagespeed";

// shortcut: süreç içi 24 saatlik önbellek (hız günde bir değişmez, Google kotası korunur); çok sunuculu olunca veritabanına taşı.
const cache = new Map<string, { at: number; body: unknown }>();
// Ortak (kullanıcı anahtarsız) kota dolunca 1 saat Google'a gidilmez: her panel açılışı dolu kotayı yeniden zorlamasın.
let sharedQuotaUntil = 0;

/** GET /api/pagespeed?url=&strategy=mobile|desktop — gerçek kullanıcı (CrUX) + laboratuvar hız verisi. */
export async function GET(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const rl = rateLimit(`psi:${user.id}`, 40, 60 * 60 * 1000);
  if (!rl.allowed) return NextResponse.json({ error: "Saatlik hız ölçümü sınırına ulaştın." }, { status: 429, headers: { "Retry-After": String(retryAfterSeconds(rl.resetAt)) } });
  const url = req.nextUrl.searchParams.get("url") ?? "";
  if (/^https?:\/\/(localhost|127\.|0\.0\.0\.0|10\.|192\.168\.)/i.test(url)) return NextResponse.json({ error: "Yerel adresler Google tarafından ölçülemez." }, { status: 400 });
  if (!/^https?:\/\/[^/\s]+\.[^/\s]+/.test(url)) return NextResponse.json({ error: "Geçerli bir adres gir (https://…)." }, { status: 400 });
  const strategy = req.nextUrl.searchParams.get("strategy") === "desktop" ? "desktop" : "mobile";
  const i = await getIntegration(user.id, "google_psi").catch(() => null);
  const key = `${strategy}|${url}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 864e5) return NextResponse.json(hit.body);
  const ownKey = !!i?.secrets.apiKey;
  if (!ownKey && Date.now() < sharedQuotaUntil) return NextResponse.json({ error: PSI_QUOTA_MSG }, { status: 429 });
  try {
    const body = await runPageSpeed(url, { strategy, apiKey: i?.secrets.apiKey });
    if (cache.size > 2000) cache.clear();
    cache.set(key, { at: Date.now(), body });
    return NextResponse.json(body);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Ölçüm başarısız";
    const quota = msg === PSI_QUOTA_MSG;
    if (quota && !ownKey) sharedQuotaUntil = Date.now() + 3600_000;
    return NextResponse.json({ error: msg }, { status: quota ? 429 : 502 });
  }
}
