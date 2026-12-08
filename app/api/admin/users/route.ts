import { NextRequest, NextResponse } from "next/server";
import { createPasswordResetPath, requireUser } from "@/lib/auth";
import { getUserPlan, listUsersForAdmin, setUserPlan } from "@/lib/db";
import { isPlanId } from "@/lib/plans";

/** Yalnızca sahip hesabı. */
async function owner() {
  const u = await requireUser();
  return u && (await getUserPlan(u.id)) === "owner" ? u : null;
}

/** GET: kayıtlı kullanıcılar. */
export async function GET() {
  if (!(await owner())) return NextResponse.json({ error: "Yetkin yok" }, { status: 403 });
  return NextResponse.json({ users: await listUsersForAdmin() });
}

/** PUT { userId, plan }: ödeme alındıktan sonra paketi elle ata (free = deneme/ücretsiz). */
export async function PUT(req: NextRequest) {
  if (!(await owner())) return NextResponse.json({ error: "Yetkin yok" }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const userId = Number(b.userId);
  if (!Number.isInteger(userId) || !isPlanId(String(b.plan))) return NextResponse.json({ error: "Geçersiz kullanıcı ya da paket" }, { status: 400 });
  await setUserPlan(userId, String(b.plan));
  return NextResponse.json({ ok: true });
}

/** POST { userId }: tek kullanımlık şifre sıfırlama bağlantısı (müşteriye sen iletirsin). */
export async function POST(req: NextRequest) {
  if (!(await owner())) return NextResponse.json({ error: "Yetkin yok" }, { status: 403 });
  const userId = Number((await req.json().catch(() => ({}))).userId);
  if (!Number.isInteger(userId)) return NextResponse.json({ error: "Geçersiz kullanıcı" }, { status: 400 });
  return NextResponse.json({ url: `${req.nextUrl.origin}${await createPasswordResetPath(userId)}` });
}
