import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getGeoOpportunities, getLatestGeoRunFull, saveGeoOpportunities } from "@/lib/db";
import { getActiveProject } from "@/lib/project-context";
import { rateLimit } from "@/lib/rate-limit";
import { citedVideos, classifyResults, ownerOf, summarize, type YtQuestion, type YtVideo } from "@/lib/youtube-visibility";

export const maxDuration = 120;
const keyOf = (at: string) => `youtube:${at}`;
// YouTube arama sonuçları başlıkları HTML kodlu verir ("&#39;").
const decode = (s: string) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
// Aynı Google Cloud anahtarı (PageSpeed için alınan) YouTube Data API v3 de etkinse çalışır.
const apiKey = () => process.env.YOUTUBE_API_KEY || process.env.GOOGLE_PSI_API_KEY || "";

async function latest(userId: number) {
  const p = await getActiveProject(userId);
  const geo = p ? ((await getLatestGeoRunFull(userId, p.domain)) ?? (await getLatestGeoRunFull(userId, `www.${p.domain}`))) : null;
  if (!p || !geo || !geo.runs.length) return null;
  const rivals = (p.competitors.length ? p.competitors : geo.competitors).map((c) => ({ name: c.name }));
  return { p, geo, own: [geo.brand.name, ...p.aliases], rivals };
}

/** AI cevaplarının kaynak gösterdiği videolar: başlık ve kanal YouTube oEmbed'den (anahtarsız). */
async function cited(l: NonNullable<Awaited<ReturnType<typeof latest>>>) {
  const list = citedVideos(l.geo.runs).slice(0, 10);
  return Promise.all(
    list.map(async (v) => {
      const o = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(v.url)}&format=json`, { signal: AbortSignal.timeout(8000) })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
      const video: YtVideo = { id: v.id, title: String(o?.title ?? ""), channel: String(o?.author_name ?? "") };
      return { ...v, ...video, ...ownerOf(video, l.own, l.rivals) };
    })
  );
}

/** GET — AI'ın kaynak gösterdiği videolar + kayıtlı YouTube araması (yoksa null). */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const l = await latest(user.id);
  if (!l) return NextResponse.json({ none: true });
  const results = await getGeoOpportunities<YtQuestion[]>(user.id, l.geo.brand.domain, keyOf(l.geo.createdAt));
  return NextResponse.json({ configured: !!apiKey(), cited: await cited(l), results, summary: results ? summarize(results) : null });
}

/** POST — takip edilen soruları YouTube'da ara (en fazla 10 soru; AI kotası harcamaz, YouTube API kotası harcar), kaydet. */
export async function POST() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  if (!apiKey()) return NextResponse.json({ error: "YouTube araması için Google API anahtarı gerekli (Render'da YOUTUBE_API_KEY ya da YouTube Data API v3 etkin GOOGLE_PSI_API_KEY)." }, { status: 400 });
  if (!rateLimit(`youtube:${user.id}`, 5, 60 * 60 * 1000).allowed) return NextResponse.json({ error: "Saatte en fazla 5 YouTube taraması yapılabilir." }, { status: 429 });
  const l = await latest(user.id);
  if (!l) return NextResponse.json({ error: "Önce bir GEO testi çalıştır." }, { status: 400 });
  // Markasız sorular önce: markayı zaten soran soruda kendi videosu çıkması bir şey söylemez.
  const prompts = [...new Map(l.geo.runs.map((r) => [r.promptText, r.branded])).entries()].sort((a, b) => Number(a[1]) - Number(b[1])).map(([q]) => q).slice(0, 10);
  try {
    const raw = await Promise.all(
      prompts.map(async (q) => {
        const qs = new URLSearchParams({ part: "snippet", type: "video", maxResults: "10", regionCode: "TR", relevanceLanguage: "tr", q: q.slice(0, 200), key: apiKey() });
        const r = await fetch(`https://www.googleapis.com/youtube/v3/search?${qs}`, { signal: AbortSignal.timeout(15000) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(r.status === 403 ? "YouTube Data API bu anahtarda etkin değil ya da günlük kota doldu (Google Cloud → YouTube Data API v3 → Enable)." : `YouTube: HTTP ${r.status}`);
        const videos: YtVideo[] = (j.items ?? []).map((it: any) => ({ id: String(it.id?.videoId ?? ""), title: decode(String(it.snippet?.title ?? "")), channel: decode(String(it.snippet?.channelTitle ?? "")) })).filter((v: YtVideo) => v.id);
        return { question: q, videos };
      })
    );
    const results = classifyResults(raw, l.own, l.rivals);
    await saveGeoOpportunities(user.id, l.geo.brand.domain, keyOf(l.geo.createdAt), results);
    return NextResponse.json({ results, summary: summarize(results) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "YouTube araması yapılamadı" }, { status: 502 });
  }
}
