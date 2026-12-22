import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isGuestAccount, isSharedAccount, requireUser } from "@/lib/auth";
import { createShareLink, getShareLink, listShareLinks, revokeShareLink, setShareSnapshot } from "@/lib/db";
import { buildShareSnapshot } from "@/lib/share-payload";
import { getActiveProject } from "@/lib/project-context";
import { hashSharePassword } from "@/lib/share-link";
import { isValidShareLogo, shareColorOk } from "@/lib/share-brand";

/** GET ?kind= — aktif projenin geçerli paylaşım linkleri (rapor | aylik). POST {days, kind, password?, agency?, whiteLabel?, frozen?} — yeni link (şifre hash'lenir; frozen: o anki hâli sabitlenir). PATCH {token, frozen} — sabit sürümü yenile ya da canlıya çevir. DELETE {token} — iptal. */
const kindOf = (v: unknown) => (v === "aylik" ? "aylik" : "rapor");

export async function GET(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const p = await getActiveProject(user.id);
  return NextResponse.json({ links: p ? await listShareLinks(user.id, p.domain, kindOf(req.nextUrl.searchParams.get("kind"))) : [] });
}

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const b = z
    .object({
      days: z.union([z.literal(7), z.literal(30), z.literal(90)], { message: "Süre 7, 30 ya da 90 gün olmalı" }),
      kind: z.enum(["rapor", "aylik"]).default("rapor"),
      password: z.string().max(100).optional().transform((v) => v?.trim() || undefined).refine((v) => !v || v.length >= 6, "Şifre en az 6 karakter olmalı"),
      agency: z.string().trim().max(80).optional(),
      whiteLabel: z.boolean().optional(),
      frozen: z.boolean().optional(),
      logo: z.string().refine(isValidShareLogo, "Logo PNG, JPG ya da WebP olmalı ve 110 KB'ı geçmemeli").optional(),
      color: z.string().refine(shareColorOk, "Bu renk beyaz zeminde okunmuyor; daha koyu bir renk seç").optional(),
    })
    .safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: b.error.issues[0]?.message ?? "Geçersiz istek" }, { status: 400 });
  const p = await getActiveProject(user.id);
  if (!p) return NextResponse.json({ error: "Önce bir proje seç" }, { status: 400 });
  const anon = isGuestAccount(user.email) || isSharedAccount(user.email); // misafir başkası adına markalı sayfa açamaz (oltalama)
  const { days, kind, password, frozen } = b.data;
  const { agency, whiteLabel, logo, color } = anon ? ({} as Partial<typeof b.data>) : b.data;
  const link = await createShareLink(user.id, p.domain, days, kind, { passwordHash: password ? hashSharePassword(password) : null, agency: agency || null, whiteLabel, logo: logo ?? null, color: color?.toLowerCase() ?? null });
  if (frozen) await setShareSnapshot(user.id, link.token, await buildShareSnapshot({ userId: user.id, domain: link.domain, kind }));
  return NextResponse.json({ link: frozen ? { ...link, frozenAt: new Date().toISOString() } : link });
}

export async function DELETE(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const b = z.object({ token: z.string().min(10).max(100) }).safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Geçersiz link" }, { status: 400 });
  await revokeShareLink(user.id, b.data.token);
  return NextResponse.json({ ok: true });
}

export async function PATCH(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const b = z.object({ token: z.string().min(10).max(100), frozen: z.boolean() }).safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  const link = await getShareLink(b.data.token);
  if (!link || link.userId !== user.id) return NextResponse.json({ error: "Link bulunamadı" }, { status: 404 });
  const ok = await setShareSnapshot(user.id, link.token, b.data.frozen ? await buildShareSnapshot(link) : null);
  if (!ok) return NextResponse.json({ error: "Link bulunamadı" }, { status: 404 });
  return NextResponse.json({ frozenAt: b.data.frozen ? new Date().toISOString() : null });
}
