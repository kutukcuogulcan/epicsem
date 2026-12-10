import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { listIssueStates, setIssueState } from "@/lib/db";

const host = (s: string) => s.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
const validSite = (s: string) => /^[a-z0-9.-]{3,253}$/.test(s);

/** GET ?site=a.com → sorun durumları. */
export async function GET(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const site = host(req.nextUrl.searchParams.get("site") ?? "");
  if (!validSite(site)) return NextResponse.json({ error: "Geçersiz site." }, { status: 400 });
  return NextResponse.json({ states: await listIssueStates(user.id, site) });
}

/** PUT { site, code, status: "resolved" | "paused" | null, days? } */
export async function PUT(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const site = host(String(b.site ?? ""));
  const code = String(b.code ?? "");
  const status = b.status === "resolved" || b.status === "paused" ? b.status : null;
  if (!validSite(site) || !/^[a-z0-9-]{1,60}$/.test(code)) return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  const days = Math.min(365, Math.max(1, Number(b.days) || 30));
  await setIssueState(user.id, site, code, status, status === "paused" ? new Date(Date.now() + days * 864e5) : null);
  return NextResponse.json({ states: await listIssueStates(user.id, site) });
}
