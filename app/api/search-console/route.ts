import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getIntegration } from "@/lib/db";
import { googleAccessToken, serviceAccount } from "@/lib/google-sa";
import { brandSplit, brandTermFromSite, cannibalization, quickWins, totals, type GscRow } from "@/lib/gsc-insights";

const GSC = "https://www.googleapis.com/auth/webmasters.readonly";
// shortcut: süreç içi 1 saatlik önbellek (Search Console kotası korunsun); çok sunuculu olunca veritabanına taşı.
const cache = new Map<string, { at: number; body: unknown }>();
const iso = (d: Date) => d.toISOString().slice(0, 10);

async function query(site: string, startDate: string, endDate: string, dimensions: string[], rowLimit: number): Promise<GscRow[]> {
  const token = await googleAccessToken([GSC]);
  const r = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ startDate, endDate, dimensions, rowLimit }),
    signal: AbortSignal.timeout(30_000),
  });
  const j = await r.json().catch(() => ({}));
  if (r.status === 403) throw new Error("Servis hesabı bu Search Console sitesine eklenmemiş (Ayarlar → Kullanıcılar ve izinler).");
  if (!r.ok) throw new Error(`Search Console: ${j.error?.message ?? `HTTP ${r.status}`}`);
  return j.rows ?? [];
}

/** GET ?days=28|90 → Search Console trafik analizi: dönem karşılaştırması, sorgular, sayfalar, hızlı kazanımlar, yamyamlık, marka payı. */
export async function GET(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const days = [7, 28, 90].includes(Number(req.nextUrl.searchParams.get("days"))) ? Number(req.nextUrl.searchParams.get("days")) : 28;
  const sa = serviceAccount();
  if (!sa) return NextResponse.json({ ready: false, saEmail: null });
  const integ = await getIntegration(user.id, "google_analytics");
  const site = (integ?.config.gscSite ?? "").trim();
  // Doğrulanmamış (ör. başkasına ait mülk) bağlantı okunmaz.
  if (!site || integ?.config._status !== "ok") return NextResponse.json({ ready: true, saEmail: sa.client_email, connected: false });

  const key = `${user.id}:${site}:${days}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 3600_000) return NextResponse.json(hit.body);

  const end = new Date(Date.now() - 2 * 864e5); // Search Console verisi ~2 gün geriden gelir
  const start = new Date(end.getTime() - (days - 1) * 864e5);
  const prevEnd = new Date(start.getTime() - 864e5);
  const prevStart = new Date(prevEnd.getTime() - (days - 1) * 864e5);
  try {
    const [daily, prev, queries, pages, queryPages] = await Promise.all([
      query(site, iso(start), iso(end), ["date"], days),
      query(site, iso(prevStart), iso(prevEnd), ["date"], days),
      query(site, iso(start), iso(end), ["query"], 5000),
      query(site, iso(start), iso(end), ["page"], 1000),
      query(site, iso(start), iso(end), ["query", "page"], 5000),
    ]);
    // shortcut: marka terimi yalnızca alan adından; proje adı/takma adlar eklenince onlar da geçilsin.
    const brandTerm = brandTermFromSite(site);
    const top = (rows: GscRow[]) => rows.slice(0, 50).map((r) => ({ key: r.keys[0], clicks: r.clicks, impressions: r.impressions, position: r.position }));
    const body = {
      ready: true,
      saEmail: sa.client_email,
      connected: true,
      site,
      days,
      range: { start: iso(start), end: iso(end) },
      current: totals(daily),
      previous: prev.length ? totals(prev) : null,
      daily: daily.map((r) => ({ date: r.keys[0], clicks: r.clicks, impressions: r.impressions })),
      queries: top(queries),
      pages: top(pages),
      quickWins: quickWins(queries),
      cannibalization: cannibalization(queryPages),
      brandTerm,
      brand: brandSplit(queries, [brandTerm]),
    };
    cache.set(key, { at: Date.now(), body });
    return NextResponse.json(body);
  } catch (e) {
    return NextResponse.json({ ready: true, saEmail: sa.client_email, connected: true, site, days, error: e instanceof Error ? e.message : "Search Console okunamadı" });
  }
}
