import { NextRequest, NextResponse } from "next/server";
import { getGeoOpportunities, getShareLink, listActionItems } from "@/lib/db";
import { loadReportData } from "@/lib/geo-report-data";
import { aioReport } from "@/lib/aio-run";
import { loadMonthlyData } from "@/lib/monthly-data";
import { summaryKey, type GeoSummary } from "@/lib/geo-summary-write";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { shareCookieName, shareCookieOk, shareCookieValue, verifySharePassword } from "@/lib/share-link";

/** GET /api/share/:token — girişsiz, salt okunur rapor (link geçerliyse). AI çağrısı yapmaz; kayıtlı özet varsa ekler. */
export async function GET(req: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  if (!rateLimit(`share-view:${getClientIp(req)}`, 120, 60 * 60 * 1000).allowed) return NextResponse.json({ error: "Çok fazla istek." }, { status: 429 });
  const { token } = await ctx.params;
  const link = await getShareLink(token);
  if (!link) return NextResponse.json({ error: "Bu link geçersiz, süresi dolmuş ya da iptal edilmiş." }, { status: 404 });
  if (!shareCookieOk(token, link.passwordHash, req.cookies.get(shareCookieName(token))?.value)) return NextResponse.json({ error: "Bu rapor şifreli.", needsPassword: true }, { status: 401 });
  const brand = { agency: link.agency, whiteLabel: link.whiteLabel }; // logo/renk sayfada sunucu tarafında basılır
  if (link.kind === "aylik") {
    const days = [30, 60, 90].includes(Number(req.nextUrl.searchParams.get("days"))) ? Number(req.nextUrl.searchParams.get("days")) : 30;
    const m = await loadMonthlyData(link.userId, days, link.domain);
    return NextResponse.json({ ...(m ?? { report: null }), kind: "aylik", sharedUntil: link.expiresAt, ...brand });
  }
  const d = await loadReportData(link.userId, link.domain);
  if (!d) return NextResponse.json({ report: null, sharedUntil: link.expiresAt, ...brand });
  const summary = await getGeoOpportunities<GeoSummary>(link.userId, d.domain, summaryKey(d.createdAt)).catch(() => null);
  // Cevap alıntıları (excerpts) paylaşılmaz: yalnızca raporun kendisi.
  const { excerpts: _e, ...rest } = d;
  const siteItems = (await listActionItems(link.userId, d.domain).catch(() => []))
    .filter((x) => x.status === "open" && /^(sayfa|teknik|kaynak|aio) /.test(x.key))
    .slice(0, 12)
    .map((x) => ({ title: x.title, why: x.why, impact: x.impact }));
  return NextResponse.json({ ...rest, summary, siteItems, aio: await aioReport(link.userId, d.domain), sharedUntil: link.expiresAt, ...brand });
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
