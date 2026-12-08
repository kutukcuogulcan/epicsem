import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie, getCurrentUser, isSharedAccount } from "@/lib/auth";
import { deleteUserData, getUserPlan } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ user: null }, { status: 401 });
  return NextResponse.json({ user });
}

/** DELETE { confirm: e-posta }: hesabı ve bütün verisini kalıcı siler. Sahip hesabı silinemez. */
export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  if ((await getUserPlan(user.id)) === "owner" || isSharedAccount(user.email)) return NextResponse.json({ error: "Bu hesap silinemez." }, { status: 400 });
  const b = await req.json().catch(() => ({}));
  if (String(b.confirm ?? "").trim().toLowerCase() !== user.email.toLowerCase()) return NextResponse.json({ error: "Onay için e-posta adresini aynen yaz." }, { status: 400 });
  try {
    await deleteUserData(user.id);
  } catch (e) {
    console.error("[auth/me] silme:", e);
    return NextResponse.json({ error: "Hesap silinemedi, destekle iletişime geç." }, { status: 500 });
  }
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
