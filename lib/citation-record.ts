import * as cheerio from "cheerio";
import { buildSamples, featuresOf } from "@/lib/citation-samples";
import { insertCitationSamples, pendingCitationSamples, setCitationFeatures } from "@/lib/db";
import { safeFetch } from "@/lib/safe-fetch";

/** Gerçek AI cevaplarından atıf örneklerini kaydeder (ek API maliyeti yok; motorun zaten döndürdüğü listeler). Hata testi bozmaz. */
export function recordCitationSamples(runs: { engine: string; promptText: string; retrieved?: string[]; citations: { url: string }[] }[]): void {
  void Promise.all(
    runs
      .filter((r) => r.retrieved?.length) // yalnız bulunan sayfaları veren motorlar: 0 etiketi ancak böyle güvenilir
      .map((r) => insertCitationSamples(r.engine, r.promptText, buildSamples(r.retrieved!, r.citations.map((c) => c.url))))
  ).catch((e) => console.error("[citation-samples] kaydedilemedi:", e instanceof Error ? e.message : e));
}

/** Bekleyen örneklerin sayfalarını okuyup özelliklerini yazar (cron). Okunamayan sayfa hata ile işaretlenir. */
export async function fillCitationFeatures(limit = 80): Promise<{ done: number; failed: number }> {
  const rows = await pendingCitationSamples(limit);
  let done = 0;
  let failed = 0;
  // shortcut: 6 saatte bir 120 sayfa (12'şer paralel, cron isteği 300 sn'yi aşmasın); örnek birikimi bunu geçerse cron sıklığını artır.
  for (let i = 0; i < rows.length; i += 12) {
    await Promise.all(
      rows.slice(i, i + 12).map(async (r) => {
        try {
          const res = await safeFetch(r.url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; EpicsemBot/1.0)" } }, { timeoutMs: 15_000, maxBytes: 3_000_000 });
          if (!res.ok || !(res.headers.get("content-type") ?? "").includes("html")) throw new Error(`HTTP ${res.status}`);
          await setCitationFeatures(r.id, featuresOf(cheerio.load(await res.text()), res.url || r.url, r.prompt));
          done++;
        } catch (e) {
          await setCitationFeatures(r.id, { error: (e instanceof Error ? e.message : String(e)).slice(0, 200) }).catch(() => undefined);
          failed++;
        }
      })
    );
  }
  return { done, failed };
}
