import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { listIssueStates, setIssueState } from "@/lib/db";
import { PAGE_LOCAL_ISSUES, stillHas } from "@/lib/bulk-analysis";
import { recrawlPages } from "@/lib/site-bulk-crawler";
import { rateLimit } from "@/lib/rate-limit";

export const maxDuration = 60;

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

/**
 * POST { site, code, urls } — "Düzelttim, kontrol et": sorunu taşıyan sayfaları yeniden tarar.
 * Hiçbirinde kalmadıysa sorun çözüldü işaretlenir; kalanlar döner. Yalnızca sayfaya bakılarak bulunan sorunlar.
 */
export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const site = host(String(b.site ?? ""));
  const code = String(b.code ?? "");
  if (!validSite(site) || !/^[a-z0-9-]{1,60}$/.test(code)) return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  if (!PAGE_LOCAL_ISSUES.has(code)) return NextResponse.json({ error: "Bu sorun site geneline bakılarak bulunuyor; doğrulamak için siteyi yeniden tara." }, { status: 400 });
  const urls: string[] = [...new Set<string>((Array.isArray(b.urls) ? b.urls : []).map(String))].filter((u) => {
    try {
      const x = new URL(u);
      return /^https?:$/.test(x.protocol) && host(x.hostname) === site;
    } catch {
      return false;
    }
  });
  if (!urls.length || urls.length > 50) return NextResponse.json({ error: "1-50 arası bu siteye ait sayfa gönderilmeli." }, { status: 400 });
  if (!rateLimit(`issue-verify:${user.id}`, 20, 60 * 60 * 1000).allowed) return NextResponse.json({ error: "Saatte en fazla 20 doğrulama yapılabilir." }, { status: 429 });
  const rows = await recrawlPages(urls, site);
  const remaining = stillHas(code, rows);
  const checked = rows.length;
  if (checked === urls.length && !remaining.length) await setIssueState(user.id, site, code, "resolved", null);
  return NextResponse.json({ checked, total: urls.length, remaining, states: await listIssueStates(user.id, site) });
}
