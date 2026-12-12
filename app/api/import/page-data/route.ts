import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getIntegration } from "@/lib/db";
import { bingPages, bingSites } from "@/lib/bing";
import { ga4, googleAccessToken, serviceAccount } from "@/lib/google-sa";
import { aiSessionsByPage, ga4AiReportBody, parseGa4Rows } from "@/lib/ai-traffic";
import { cruxForUrl, type FieldSpeed } from "@/lib/page-speed-field";
import { normalizeUrl } from "@/lib/own-citations";
import { rateLimit } from "@/lib/rate-limit";

export const maxDuration = 60;
// shortcut: süreç içi önbellek (Bing/GSC 6 saat, CrUX 24 saat; kota korunsun); çok sunuculu olunca veritabanına taşı.
const cache = new Map<string, { at: number; body: unknown }>();
const host = (s: string) => s.trim().toLowerCase().replace(/^sc-domain:/, "").replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");

async function gscPages(site: string, days = 28) {
  const token = await googleAccessToken(["https://www.googleapis.com/auth/webmasters.readonly"]);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const end = new Date(Date.now() - 2 * 864e5); // Search Console verisi ~2 gün geriden gelir
  const r = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ startDate: iso(new Date(end.getTime() - days * 864e5)), endDate: iso(end), dimensions: ["page"], rowLimit: 5000 }),
    signal: AbortSignal.timeout(30_000),
  });
  const j = await r.json().catch(() => ({}));
  if (r.status === 403) throw new Error("Servis hesabı bu Search Console sitesine eklenmemiş (Ayarlar → Kullanıcılar ve izinler).");
  if (!r.ok) throw new Error(`Search Console: ${j.error?.message ?? `HTTP ${r.status}`}`);
  return ((j.rows ?? []) as { keys: string[]; clicks: number; impressions: number }[]).map((x) => ({ url: x.keys[0], clicks: x.clicks, impressions: x.impressions }));
}

type Traffic = { clicks: number; impressions: number };

/** GA4 mülkü birden çok siteyi kapsayabilir: yalnızca bu alan adındaki (www dahil) oturumlar. */
const onlyHost = (body: ReturnType<typeof ga4AiReportBody>, site: string) => ({
  ...body,
  dimensionFilter: { andGroup: { expressions: [body.dimensionFilter, { filter: { fieldName: "hostName", stringFilter: { matchType: "FULL_REGEXP", value: `(www\\.)?${site.replace(/\./g, "\\.")}` } } }] } },
});

/**
 * GET ?site=a.com → sayfa başına son 28 gün arama trafiği: Google (Search Console, servis hesabıyla) ve Bing (kullanıcının anahtarıyla).
 * Bağlı olmayan kaynak atlanır; notes kullanıcıya neyin eksik olduğunu söyler.
 */
export async function GET(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const site = host(req.nextUrl.searchParams.get("site") ?? "");
  if (!/^[a-z0-9.-]{3,253}$/.test(site)) return NextResponse.json({ error: "Geçersiz site." }, { status: 400 });
  const key = `t:${user.id}:${site}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 6 * 3600_000) return NextResponse.json(hit.body);

  const pages: Record<string, { gsc?: Traffic; bing?: Traffic; ai?: number }> = {};
  const add = (src: "gsc" | "bing", rows: ({ url: string } & Traffic)[]) => {
    for (const r of rows) {
      if (host(r.url) !== site) continue;
      const k = normalizeUrl(r.url);
      const cur = (pages[k] ??= {})[src] ?? { clicks: 0, impressions: 0 };
      pages[k][src] = { clicks: cur.clicks + r.clicks, impressions: cur.impressions + r.impressions };
    }
  };
  const sources: string[] = [];
  const notes: string[] = [];

  const ga = await getIntegration(user.id, "google_analytics").catch(() => null);
  const gscSite = (ga?.config.gscSite ?? "").trim();
  if (!serviceAccount()) notes.push("Google tıklamaları (Search Console) bu sunucuda henüz açılmadı.");
  else if (!gscSite || ga?.config._status !== "ok" || host(gscSite) !== site) notes.push("Google tıklamaları için Bağlantılar'dan bu sitenin Search Console'unu bağla.");
  else {
    try {
      add("gsc", await gscPages(gscSite));
      sources.push("gsc");
    } catch (e) {
      notes.push(e instanceof Error ? e.message : "Search Console okunamadı.");
    }
  }

  // AI'dan gelen ziyaret (GA4: ChatGPT, Perplexity, Gemini… kaynaklı oturumlar, açılış sayfasına göre).
  const propertyId = (ga?.config.propertyId ?? "").trim();
  if (serviceAccount() && propertyId && ga?.config._status === "ok") {
    try {
      for (const r of aiSessionsByPage(parseGa4Rows(await ga4(propertyId, onlyHost(ga4AiReportBody(28), site))), site)) {
        const k = normalizeUrl(r.url);
        (pages[k] ??= {}).ai = (pages[k].ai ?? 0) + r.sessions;
      }
      sources.push("ga4");
    } catch (e) {
      notes.push(e instanceof Error ? e.message : "GA4 okunamadı.");
    }
  } else if (serviceAccount()) notes.push("AI'dan gelen ziyaretler için Bağlantılar'dan Google Analytics (GA4) mülkünü bağla.");

  const bingKey = (await getIntegration(user.id, "bing").catch(() => null))?.secrets.apiKey;
  if (!bingKey) notes.push("Bing tıklamaları için Bağlantılar'dan Bing Webmaster anahtarını ekle.");
  else {
    try {
      const s = (await bingSites(bingKey)).find((x) => host(x.url) === site);
      if (!s) notes.push("Bu site Bing Webmaster hesabında yok.");
      else {
        add("bing", await bingPages(bingKey, s.url));
        sources.push("bing");
      }
    } catch (e) {
      notes.push(e instanceof Error ? e.message : "Bing okunamadı.");
    }
  }
  const body = { sources, notes, pages };
  cache.set(key, { at: Date.now(), body });
  return NextResponse.json(body);
}

/** POST { site, urls ≤ 25 } → gerçek kullanıcı hızı (CrUX, mobil p75). Anahtar yoksa notes. */
export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const site = host(String(b.site ?? ""));
  const urls: string[] = (Array.isArray(b.urls) ? b.urls : [])
    .map(String)
    .filter((u: string) => /^https?:\/\//.test(u) && host(u) === site)
    .slice(0, 25);
  if (!urls.length) return NextResponse.json({ error: "Bu siteye ait sayfa gönderilmeli." }, { status: 400 });
  const apiKey = (await getIntegration(user.id, "google_psi").catch(() => null))?.secrets.apiKey || process.env.GOOGLE_PSI_API_KEY;
  if (!apiKey) return NextResponse.json({ speed: {}, notes: ["Gerçek kullanıcı hızı için Bağlantılar'dan PageSpeed (Google API) anahtarını ekle."] });
  if (!rateLimit(`crux:${user.id}`, 20, 3600_000).allowed) return NextResponse.json({ error: "Saatlik sınıra ulaşıldı." }, { status: 429 });
  const speed: Record<string, FieldSpeed | null> = {};
  const notes: string[] = [];
  await Promise.all(
    urls.map(async (u) => {
      const k = `c:${u}`;
      const hit = cache.get(k);
      if (hit && Date.now() - hit.at < 24 * 3600_000) return void (speed[normalizeUrl(u)] = hit.body as FieldSpeed | null);
      try {
        const v = await cruxForUrl(u, apiKey);
        if (cache.size > 5000) cache.clear();
        cache.set(k, { at: Date.now(), body: v });
        speed[normalizeUrl(u)] = v;
      } catch (e) {
        const m = e instanceof Error ? e.message : "CrUX okunamadı";
        if (!notes.includes(m)) notes.push(m);
      }
    }),
  );
  return NextResponse.json({ speed, notes });
}
