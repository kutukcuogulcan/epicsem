import { NextRequest, NextResponse } from "next/server";
import { isCronRequest } from "@/lib/auth";
import { collectCitationSamples } from "@/lib/citation-collect";

export const maxDuration = 300;

/** POST /api/citation-samples/collect — günlük cron: sabit soru havuzundan bugünkü dilimi sorup atıf örneklerini yazar. */
export async function POST(req: NextRequest) {
  if (!isCronRequest(req)) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  return NextResponse.json(await collectCitationSamples());
}
