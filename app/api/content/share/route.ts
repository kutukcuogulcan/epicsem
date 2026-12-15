import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createShareLink, draftShareStatus, getContentDraft, setShareSnapshot } from "@/lib/db";

/** GET ?draftId — yazının son onay linki ve müşterinin kararı. */
export async function GET(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const id = Number(req.nextUrl.searchParams.get("draftId"));
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "draftId gerekli" }, { status: 400 });
  return NextResponse.json({ share: await draftShareStatus(user.id, id) });
}

/** POST {draftId, agency?} — yazıyı müşteriye onaya gönderir: o anki hali sabitlenir, 30 gün geçerli link. */
export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const b = z.object({ draftId: z.number().int().positive(), agency: z.string().trim().max(80).optional() }).safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: b.error.issues[0]?.message ?? "Geçersiz istek" }, { status: 400 });
  const d = await getContentDraft(user.id, b.data.draftId);
  if (!d) return NextResponse.json({ error: "Yazı bulunamadı" }, { status: 404 });
  const agency = b.data.agency || null;
  const link = await createShareLink(user.id, d.site || "yazi", 30, "yazi", { agency });
  const { title, metaDescription, bodyMarkdown } = d.article;
  await setShareSnapshot(user.id, link.token, { draftId: d.id, title, metaDescription, bodyMarkdown, agency, sentAt: new Date().toISOString() });
  return NextResponse.json({ share: await draftShareStatus(user.id, d.id) });
}
