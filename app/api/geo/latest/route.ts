import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getLatestGeoRunFull } from "@/lib/db";
import { computeUrlStats } from "@/lib/geo-engine";

/** GET /api/geo/latest[?domain=] — son GEO testinin ayrıntıları (rakip kartları ve fırsatlar için). */
export async function GET(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const domain = req.nextUrl.searchParams.get("domain") || undefined;
  const run = await getLatestGeoRunFull(user.id, domain);
  // URL tablosu kayıtlı testten de hesaplansın (önceden yalnızca test çalıştığı an doluyordu).
  return NextResponse.json({ run, urlStats: run ? computeUrlStats(run.runs, run.brand, run.competitors) : [] });
}
