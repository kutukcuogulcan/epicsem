import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { projectActions } from "@/lib/seo-actions-sync";

/** GET /api/actions → aktif projenin Yapılacaklar listesi (gizlenenler hariç). Durum değişikliği: PATCH /api/geo/action-items. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const { domain, items } = await projectActions(user.id);
  return NextResponse.json({ domain, items: items.filter((x) => x.status !== "dismissed") });
}
