import { NextResponse } from "next/server";
import { pingDb } from "@/lib/db";

export const dynamic = "force-dynamic";

// Render health check ve uptime izleyici için; ayrıntı sızdırmaz.
export async function GET() {
  try {
    await pingDb();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
