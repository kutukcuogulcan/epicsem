import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getShareLink, recordShareApproval } from "@/lib/db";
import { isPreviewBot } from "@/lib/share-link";
import { getClientIp, rateLimit } from "@/lib/rate-limit";

/** POST {token, decision, note?} — girişsiz: müşteri paylaşılan yazıyı onaylar ya da değişiklik ister. */
export async function POST(req: NextRequest) {
  const b = z
    .object({ token: z.string().regex(/^[\w-]{10,100}$/), decision: z.enum(["onay", "degisiklik"]), note: z.string().trim().max(2000).optional() })
    .safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  if (b.data.decision === "degisiklik" && !b.data.note) return NextResponse.json({ error: "Neyin değişmesini istediğinizi yazın." }, { status: 400 });
  if (isPreviewBot(req.headers.get("user-agent"))) return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  if (!rateLimit(`share-approve:${getClientIp(req)}`, 10, 60 * 60 * 1000).allowed) return NextResponse.json({ error: "Çok fazla deneme, biraz sonra tekrar deneyin." }, { status: 429 });
  const link = await getShareLink(b.data.token).catch(() => null);
  if (!link || link.kind !== "yazi") return NextResponse.json({ error: "Link geçersiz ya da süresi dolmuş." }, { status: 404 });
  if (!(await recordShareApproval(b.data.token, b.data.decision, b.data.note || null))) return NextResponse.json({ error: "Kaydedilemedi" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
