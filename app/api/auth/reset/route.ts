import { NextRequest, NextResponse } from "next/server";
import { resetPassword } from "@/lib/auth";
import { getClientIp } from "@/lib/rate-limit";
import { rateLimitShared } from "@/lib/rate-limit-db";

/** POST { token, password }: sıfırlama bağlantısıyla yeni şifre. */
export async function POST(req: NextRequest) {
  if (!(await rateLimitShared(`reset:${getClientIp(req)}`, 10, 15 * 60 * 1000)).allowed) return NextResponse.json({ error: "Çok fazla deneme, biraz bekle." }, { status: 429 });
  const b = await req.json().catch(() => ({}));
  try {
    await resetPassword(String(b.token ?? ""), String(b.password ?? ""));
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Şifre değiştirilemedi" }, { status: 400 });
  }
}
