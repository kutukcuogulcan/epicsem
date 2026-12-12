import { NextRequest, NextResponse } from "next/server";
import { getShareLink, getShareSnapshot } from "@/lib/db";
import { buildSharePayload, MONTHLY_DAYS } from "@/lib/share-payload";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { shareCookieName, shareCookieOk, shareCookieValue, verifySharePassword } from "@/lib/share-link";

/** GET /api/share/:token — girişsiz, salt okunur rapor (link geçerliyse). Sabitlenmişse kayıtlı sürüm, değilse güncel veri. */
export async function GET(req: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  if (!rateLimit(`share-view:${getClientIp(req)}`, 120, 60 * 60 * 1000).allowed) return NextResponse.json({ error: "Çok fazla istek." }, { status: 429 });
  const { token } = await ctx.params;
  const link = await getShareLink(token);
  if (!link) return NextResponse.json({ error: "Bu link geçersiz, süresi dolmuş ya da iptal edilmiş." }, { status: 404 });
  if (!shareCookieOk(token, link.passwordHash, req.cookies.get(shareCookieName(token))?.value)) return NextResponse.json({ error: "Bu rapor şifreli.", needsPassword: true }, { status: 401 });
  const brand = { agency: link.agency, whiteLabel: link.whiteLabel, frozenAt: link.frozenAt }; // logo/renk sayfada sunucu tarafında basılır
  const q = Number(req.nextUrl.searchParams.get("days"));
  const days = link.kind === "aylik" ? ((MONTHLY_DAYS as readonly number[]).includes(q) ? q : 30) : 0;
  const snap = link.frozenAt ? await getShareSnapshot(token) : null;
  const data = (snap?.[String(days)] as Record<string, unknown> | undefined) ?? (await buildSharePayload(link, days || 30));
  return NextResponse.json({ ...data, sharedUntil: link.expiresAt, ...brand });
}

/** POST {password} — şifreli linki açar: doğruysa bu linke özel httpOnly çerez verir. Deneme sınırı IP+link başına. */
export async function POST(req: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  if (!rateLimit(`share-pw:${getClientIp(req)}:${token}`, 10, 15 * 60 * 1000).allowed) return NextResponse.json({ error: "Çok fazla deneme. 15 dakika sonra tekrar dene." }, { status: 429 });
  const link = await getShareLink(token);
  if (!link) return NextResponse.json({ error: "Bu link geçersiz, süresi dolmuş ya da iptal edilmiş." }, { status: 404 });
  if (!link.passwordHash) return NextResponse.json({ ok: true });
  const pw = String((await req.json().catch(() => null))?.password ?? "").slice(0, 100);
  if (!verifySharePassword(pw, link.passwordHash)) return NextResponse.json({ error: "Şifre yanlış." }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(shareCookieName(token), shareCookieValue(token, link.passwordHash), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", expires: new Date(link.expiresAt) });
  return res;
}
