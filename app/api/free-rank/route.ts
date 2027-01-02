import { NextRequest, NextResponse } from "next/server";
import { trackFreeTool } from "@/lib/free-track";
import { z } from "zod";
import { dataForSeoReady, fetchSerp } from "@/lib/aio-run";
import { countryOf } from "@/lib/country";
import { googleSerp } from "@/lib/serp";
import { findRank, normDomain, validDomain, type RankRow } from "@/lib/free-rank";
import { getClientIp, retryAfterSeconds } from "@/lib/rate-limit";
import { rateLimitShared } from "@/lib/rate-limit-db";
import { isOwnerViewer } from "@/lib/auth";

export const maxDuration = 90;

export interface FreeRankResult {
  domain: string;
  keyword: string;
  depth: number;
  hit: RankRow | null;
  top: RankRow[];
  aiOverview: boolean;
  checkedAt: string;
}

const schema = z.object({ domain: z.string().max(200), keyword: z.string().trim().min(2).max(80) });

/**
 * POST /api/free-rank — giriş gerektirmeyen ücretsiz Google sıra bulucu (Türkiye, masaüstü).
 * Kaynak: DataForSEO (haftalık ortak önbellekli) ya da SERPAPI_API_KEY; ilk 10 (Google tek aramada 10 sonuç veriyor). IP başına saatte 5, toplamda günde 300 sorgu.
 */
export async function POST(req: NextRequest) {
  const b = schema.safeParse(await req.json().catch(() => null));
  const domain = b.success ? normDomain(b.data.domain) : "";
  if (!b.success || !validDomain(domain)) return NextResponse.json({ error: "Site adresini (ör. siteniz.com) ve 2-80 karakterlik bir anahtar kelime yaz." }, { status: 400 });
  const keyword = b.data.keyword.replace(/\s+/g, " ");

  const useDfs = dataForSeoReady();
  if (!useDfs && !process.env.SERPAPI_API_KEY) return NextResponse.json({ error: "Sıra bulucu şu an kapalı: Google sonuç kaynağı bağlı değil. Birazdan tekrar dene." }, { status: 503 });

  const owner = await isOwnerViewer(); // sahip sınırsız kullanır
  const lim = owner ? { allowed: true, resetAt: 0 } : await rateLimitShared(`free-rank:${getClientIp(req)}`, 5, 60 * 60 * 1000);
  if (!lim.allowed) return NextResponse.json({ error: "Saatte en fazla 5 sorgu yapılabilir. Ücretsiz hesapla kelimelerini her gün otomatik takip edebilirsin." }, { status: 429, headers: { "Retry-After": String(retryAfterSeconds(lim.resetAt)) } });
  // Maliyet tavanı: herkesin toplamı.
  const all = owner ? { allowed: true } : await rateLimitShared("free-rank:all", 300, 24 * 3600 * 1000);
  if (!all.allowed) return NextResponse.json({ error: "Bugünkü ücretsiz sorgu hakkı doldu. Yarın tekrar dene ya da ücretsiz hesap aç." }, { status: 429 });

  try {
    let rows: RankRow[];
    let aiOverview: boolean;
    if (useDfs) {
      const { parsed } = await fetchSerp(keyword, countryOf("tr"));
      rows = parsed.organic;
      aiOverview = parsed.hasAio;
    } else {
      const s = await googleSerp(keyword, { gl: "tr", hl: "tr", num: 10 });
      rows = s.results.map((r) => ({ rank: r.position, domain: r.domain, url: r.link }));
      aiOverview = s.aiOverview;
    }
    rows = rows.filter((r) => r.rank <= 10).sort((x, y) => x.rank - y.rank);
    const result: FreeRankResult = { domain, keyword, depth: 10, hit: findRank(rows, domain), top: rows.slice(0, 10), aiOverview, checkedAt: new Date().toISOString() };
    return trackFreeTool(req, NextResponse.json({ result }), "sira");
  } catch (e) {
    console.error("[free-rank]", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Google sonuçları alınamadı, birazdan tekrar dene." }, { status: 502 });
  }
}
