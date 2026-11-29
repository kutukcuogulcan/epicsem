import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { loadMonthlyData } from "@/lib/monthly-data";

/** GET /api/geo/monthly?days=30 — aktif projenin aylık müşteri raporu. */
export async function GET(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const days = Math.min(92, Math.max(7, Number(new URL(req.url).searchParams.get("days")) || 30));
  return NextResponse.json((await loadMonthlyData(user.id, days)) ?? { report: null });
}
