import type { NextRequest, NextResponse } from "next/server";
import { REF_COOKIE } from "@/lib/auth-cookie-name";
import { isOwnerViewer } from "@/lib/auth";
import { bumpRefEvent } from "@/lib/db";

/** Ücretsiz araç kullanımını sayar ve kaynağı olmayan ziyaretçiye "arac-<araç>" kaynağını yazar; kayıt olursa hesaba geçer (lib/auth.ts signup).
 * İlk dokunuş kazanır: ?ref= ile gelen ziyaretçinin kaynağı değişmez. Sahibin kendi denemeleri sayılmaz. */
export async function trackFreeTool(req: NextRequest, res: NextResponse, tool: string): Promise<NextResponse> {
  if (await isOwnerViewer().catch(() => false)) return res;
  const cur = req.cookies.get(REF_COOKIE)?.value;
  const ref = cur && /^[a-z0-9-]{1,40}$/.test(cur) ? cur : `arac-${tool}`;
  if (ref !== cur) res.cookies.set(REF_COOKIE, ref, { path: "/", maxAge: 30 * 86400, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  await bumpRefEvent(ref, "test").catch(() => {}); // sayaç yazılamazsa sonuç yine dönsün
  return res;
}
