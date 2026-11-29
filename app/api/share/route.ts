import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createShareLink, listShareLinks, revokeShareLink } from "@/lib/db";
import { getActiveProject } from "@/lib/project-context";

/** GET — aktif projenin geçerli paylaşım linkleri. POST {days} — yeni link. DELETE {token} — iptal. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const p = await getActiveProject(user.id);
  return NextResponse.json({ links: p ? await listShareLinks(user.id, p.domain) : [] });
}

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const b = z.object({ days: z.union([z.literal(7), z.literal(30), z.literal(90)]) }).safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Süre 7, 30 ya da 90 gün olmalı" }, { status: 400 });
  const p = await getActiveProject(user.id);
  if (!p) return NextResponse.json({ error: "Önce bir proje seç" }, { status: 400 });
  return NextResponse.json({ link: await createShareLink(user.id, p.domain, b.data.days) });
}

export async function DELETE(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const b = z.object({ token: z.string().min(10).max(100) }).safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Geçersiz link" }, { status: 400 });
  await revokeShareLink(user.id, b.data.token);
  return NextResponse.json({ ok: true });
}
