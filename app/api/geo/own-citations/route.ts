import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { listGeoRunsJson } from "@/lib/db";
import { ownPageCitations } from "@/lib/own-citations";

/** GET ?domain=a.com → sitenin kendi sayfalarının AI cevaplarında kaynak gösterilmesi (son 30 / önceki 30 gün). */
export async function GET(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const domain = (req.nextUrl.searchParams.get("domain") ?? "").trim().toLowerCase().replace(/^www\./, "");
  if (!/^[a-z0-9.-]{3,253}$/.test(domain)) return NextResponse.json({ error: "Geçersiz alan adı." }, { status: 400 });
  const rows = await listGeoRunsJson(user.id, domain, 60);
  return NextResponse.json({ hasRuns: rows.length > 0, ...ownPageCitations(rows) });
}
