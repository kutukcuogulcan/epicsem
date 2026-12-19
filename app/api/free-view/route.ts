import { NextRequest, NextResponse } from "next/server";
import { isOwnerViewer } from "@/lib/auth";
import { bumpRefEvent } from "@/lib/db";
import { getClientIp, rateLimit } from "@/lib/rate-limit";

const TOOLS = new Set(["ai-test", "robots", "meta", "sira", "hiz"]);

/** POST /api/free-view {tool} — ücretsiz araç sayfası görüntülenmesi (admin'de araç → kayıt hunisi). Sahip ve aşırı istek sayılmaz. */
export async function POST(req: NextRequest) {
  const tool = String((await req.json().catch(() => null))?.tool ?? "");
  if (!TOOLS.has(tool)) return NextResponse.json({ ok: false }, { status: 400 });
  if (!rateLimit(`free-view:${getClientIp(req)}`, 30, 3600_000).allowed || (await isOwnerViewer().catch(() => false))) return NextResponse.json({ ok: true });
  await bumpRefEvent(`arac-${tool}`, "view").catch(() => {});
  return NextResponse.json({ ok: true });
}
