import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { getLatestCrawls } from "@/lib/db";
import { configuredProviders, extractJson, extractPage } from "@/lib/article-audit";
import { buildGenPrompt, normalizeGen } from "@/lib/seo-generators";
import { isDemoMode } from "@/lib/geo-providers";
import { rateLimit, retryAfterSeconds } from "@/lib/rate-limit";
import { checkQuota, consumeQuota, quotaExceededMessage } from "@/lib/usage-guard";

/** GET ?host → son site taramasında meta/başlık/şema/alt metni eksik sayfalar (üretilecek aday listesi). */
export async function GET(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const host = (req.nextUrl.searchParams.get("host") ?? "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
  if (!host) return NextResponse.json({ crawledAt: null, pages: [] });
  const [crawl] = await getLatestCrawls(user.id, host, 1);
  if (!crawl) return NextResponse.json({ crawledAt: null, pages: [] });
  const pages = crawl.result.rows
    .filter((r) => (r.statusCode ?? 200) < 300 && r.indexable !== false)
    .map((r) => ({
      url: r.url,
      missingTitle: r.issues.includes("missing-title"),
      missingMeta: r.issues.includes("missing-meta-description"),
      missingSchema: r.issues.includes("missing-schema") || r.issues.includes("missing-expected-schema"),
      missingAlt: r.metrics?.imagesMissingAlt ?? 0,
    }))
    .filter((p) => p.missingTitle || p.missingMeta || p.missingSchema || p.missingAlt > 0)
    .sort((a, b) => Number(b.missingMeta) + Number(b.missingTitle) - Number(a.missingMeta) - Number(a.missingTitle) || b.missingAlt - a.missingAlt)
    .slice(0, 100);
  return NextResponse.json({ crawledAt: crawl.createdAt, pages });
}

/** POST {url} → sayfayı okur, tek AI çağrısıyla meta başlık/açıklama, JSON-LD şema ve alt metinleri üretir. 1 içerik hakkı. */
export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const rl = rateLimit(`generators:${user.id}`, 30, 60 * 60 * 1000);
  if (!rl.allowed) return NextResponse.json({ error: "Saatlik üretim sınırına ulaştın (30). Biraz sonra tekrar dene." }, { status: 429, headers: { "Retry-After": String(retryAfterSeconds(rl.resetAt)) } });
  let url: string;
  try {
    url = z.object({ url: z.string().trim().min(3).max(2000) }).parse(await req.json()).url;
  } catch {
    return NextResponse.json({ error: "Geçerli bir sayfa adresi yaz." }, { status: 400 });
  }
  const providers = isDemoMode() ? [] : configuredProviders();
  if (!providers.length) return NextResponse.json({ error: "Yapay zekâ bağlantısı yok: üretim için bir AI anahtarı tanımlı olmalı." }, { status: 503 });
  const quota = await checkQuota(user.id, "contentGenerations", 1);
  if (!quota.allowed) return NextResponse.json({ error: quotaExceededMessage("contentGenerations", quota, 1) }, { status: 402 });

  try {
    const page = await extractPage(url);
    const prompt = buildGenPrompt(page);
    // Bir motor hata verirse (geçersiz anahtar, kota, kesinti) sıradakini dene.
    let parsed: unknown = null;
    let lastErr: unknown = null;
    for (const provider of providers) {
      try {
        parsed = extractJson((await provider.run(prompt, { json: true, maxTokens: 4000, temperature: 0.3 })).text);
        break;
      } catch (e) {
        lastErr = e;
      }
    }
    if (!parsed) throw lastErr instanceof Error ? lastErr : new Error("Yapay zekâ yanıt vermedi, tekrar dene.");
    const result = normalizeGen(parsed, page);
    if (!result.title.suggested && !result.metaDescription.suggested && !result.schema) throw new Error("Model kullanılabilir bir sonuç vermedi, tekrar dene.");
    await consumeQuota(user.id, "contentGenerations", 1);
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Üretim başarısız" }, { status: 502 });
  }
}
