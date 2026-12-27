import { NextRequest, NextResponse } from "next/server";
import { isCronRequest } from "@/lib/auth";
import { fillCitationFeatures } from "@/lib/citation-record";

export const maxDuration = 300;

/** POST /api/citation-samples/features — cron: bekleyen atıf örneklerinin sayfalarını okuyup özelliklerini yazar. */
export async function POST(req: NextRequest) {
  if (!isCronRequest(req)) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  return NextResponse.json(await fillCitationFeatures(120));
}
