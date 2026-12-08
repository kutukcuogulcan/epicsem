import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getIntegration } from "@/lib/db";
import { googleAccessToken, serviceAccount } from "@/lib/google-sa";
import { ga4AiReportBody, ga4TotalBody, parseGa4Rows, summarizeAiTraffic, type AiTrafficReport } from "@/lib/ai-traffic";

const GA = "https://www.googleapis.com/auth/analytics.readonly";
const GSC = "https://www.googleapis.com/auth/webmasters.readonly";
// shortcut: süreç içi 1 saatlik önbellek (GA4 kotası korunsun); çok sunuculu olunca veritabanına taşı.
const cache = new Map<string, { at: number; body: unknown }>();

async function ga4(propertyId: string, body: unknown) {
  const token = await googleAccessToken([GA]);
  const r = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  });
  const j = await r.json().catch(() => ({}));
  if (r.status === 403) throw new Error("Servis hesabı bu GA4 mülküne eklenmemiş (GA4 → Yönetici → Mülk erişim yönetimi → Görüntüleyici).");
  if (!r.ok) throw new Error(`GA4: ${j.error?.message ?? `HTTP ${r.status}`}`);
  return j;
}

async function gscDaily(site: string, days: number) {
  const token = await googleAccessToken([GSC]);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const end = new Date(Date.now() - 2 * 864e5); // Search Console verisi ~2 gün geriden gelir
  const start = new Date(end.getTime() - days * 864e5);
  const r = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ startDate: iso(start), endDate: iso(end), dimensions: ["date"] }),
    signal: AbortSignal.timeout(30_000),
  });
  const j = await r.json().catch(() => ({}));
  if (r.status === 403) throw new Error("Servis hesabı bu Search Console sitesine eklenmemiş (Ayarlar → Kullanıcılar ve izinler).");
  if (!r.ok) throw new Error(`Search Console: ${j.error?.message ?? `HTTP ${r.status}`}`);
  return ((j.rows ?? []) as { keys: string[]; clicks: number; impressions: number }[]).map((x) => ({ date: x.keys[0], clicks: x.clicks, impressions: x.impressions }));
}

/** GET ?days=28|90 → AI trafiği (GA4) ve Google tıklamaları (Search Console). Bağlı değilse kurulum bilgisi. */
export async function GET(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const days = [7, 28, 90].includes(Number(req.nextUrl.searchParams.get("days"))) ? Number(req.nextUrl.searchParams.get("days")) : 28;
  const sa = serviceAccount();
  if (!sa) return NextResponse.json({ ready: false, saEmail: null });
  const integ = await getIntegration(user.id, "google_analytics");
  const propertyId = (integ?.config.propertyId ?? "").trim();
  const gscSite = (integ?.config.gscSite ?? "").trim();
  // Doğrulanmamış (ör. başkasına ait mülk) bağlantı okunmaz.
  if (!propertyId || integ?.config._status !== "ok") return NextResponse.json({ ready: true, saEmail: sa.client_email, connected: false });

  const key = `${user.id}:${propertyId}:${gscSite}:${days}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 3600_000) return NextResponse.json(hit.body);

  let report: AiTrafficReport | null = null;
  let gaError: string | null = null;
  let gsc: { date: string; clicks: number; impressions: number }[] | null = null;
  let gscError: string | null = null;
  await Promise.all([
    (async () => {
      try {
        const [ai, total] = await Promise.all([ga4(propertyId, ga4AiReportBody(days)), ga4(propertyId, ga4TotalBody(days))]);
        const totalSessions = Number(total.rows?.[0]?.metricValues?.[0]?.value ?? 0) || null;
        report = summarizeAiTraffic(parseGa4Rows(ai), totalSessions);
      } catch (e) {
        gaError = e instanceof Error ? e.message : "GA4 okunamadı";
      }
    })(),
    (async () => {
      if (!gscSite) return;
      try {
        gsc = await gscDaily(gscSite, days);
      } catch (e) {
        gscError = e instanceof Error ? e.message : "Search Console okunamadı";
      }
    })(),
  ]);
  const body = { ready: true, saEmail: sa.client_email, connected: true, days, report, gaError, gsc, gscError, gscSite: gscSite || null };
  if (!gaError && !gscError) cache.set(key, { at: Date.now(), body });
  return NextResponse.json(body);
}
