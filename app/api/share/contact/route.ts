import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSession, getShareLink, recordShareContact } from "@/lib/db";
import { isPreviewBot } from "@/lib/share-link";
import { SESSION_COOKIE } from "@/lib/auth-cookie-name";
import { getClientIp, rateLimit } from "@/lib/rate-limit";

/** POST {token} — girişsiz: paylaşılan rapordaki iletişim düğmesine tıklandı. Sahip, botlar ve tekrarlar sayılmaz. */
export async function POST(req: NextRequest) {
  const token = String((await req.json().catch(() => ({}))).token ?? "");
  if (!/^[\w-]{10,100}$/.test(token) || isPreviewBot(req.headers.get("user-agent"))) return new NextResponse(null, { status: 204 });
  if (!rateLimit(`share-contact:${getClientIp(req)}:${token}`, 5, 60 * 60 * 1000).allowed) return new NextResponse(null, { status: 204 });
  const link = await getShareLink(token).catch(() => null);
  if (!link) return new NextResponse(null, { status: 204 });
  const sid = (await cookies()).get(SESSION_COOKIE)?.value;
  if (sid && (await getSession(sid).catch(() => null))?.userId === link.userId) return new NextResponse(null, { status: 204 });
  await recordShareContact(token).catch(() => {});
  return new NextResponse(null, { status: 204 });
}
