import type { ShoppingProduct } from "../types";

/**
 * ChatGPT'nin arayüzdeki gerçek cevabı (DataForSEO "ChatGPT LLM Scraper"): metin, kaynaklar, fan-out sorguları ve
 * alışveriş kartları. OpenAI API'si arayüzdeki ürün kartlarını vermez; bu kaynak verir.
 * Belge: docs.dataforseo.com/v3/ai_optimization/chat_gpt/llm_scraper/live/advanced
 */
export interface ScrapedAnswer {
  text: string;
  model: string;
  sources: string[];
  retrieved: string[];
  queries: string[];
  products: ShoppingProduct[];
}

const str = (v: unknown, n = 300) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const uniq = (a: string[]) => [...new Set(a.filter((u) => /^https?:\/\//i.test(u)))];

/** DataForSEO sonuç nesnesini (tasks[0].result[0]) cevaba çevirir. */
export function parseScraperResult(r: any): ScrapedAnswer {
  const items: any[] = Array.isArray(r?.items) ? r.items : [];
  const sources = uniq([
    ...(Array.isArray(r?.sources) ? r.sources : []).map((s: any) => str(s?.url, 2000)),
    ...items.flatMap((i) => (Array.isArray(i?.sources) ? i.sources : [])).map((s: any) => str(s?.url, 2000)),
  ]);
  const products: ShoppingProduct[] = items
    .filter((i) => i?.type === "chat_gpt_products")
    .flatMap((i) => (Array.isArray(i.items) ? i.items : []))
    .map((p: any) => ({
      title: str(p?.title, 160),
      price: typeof p?.price === "number" && Number.isFinite(p.price) ? p.price : null,
      currency: str(p?.currency, 8) || null,
      merchants: str(p?.merchants, 120) || null,
      domain: str(p?.domain, 120) || null,
      url: str(p?.url, 2000) || null,
      image: str(Array.isArray(p?.images) ? p.images[0] : "", 2000) || null,
      rating: typeof p?.rating?.value === "number" ? { value: p.rating.value, max: Number(p.rating.rating_max) || 5, votes: Number(p.rating.votes_count) || 0 } : null,
    }))
    .filter((p) => p.title)
    .slice(0, 30);
  return {
    text: typeof r?.markdown === "string" ? r.markdown : items.map((i) => str(i?.markdown, 20000)).join("\n\n"),
    model: `ChatGPT arayüzü (${str(r?.model, 40) || "web"})`,
    sources,
    retrieved: uniq((Array.isArray(r?.search_results) ? r.search_results : []).map((s: any) => str(s?.url, 2000))).slice(0, 40),
    queries: (Array.isArray(r?.fan_out_queries) ? r.fan_out_queries : []).map((q: unknown) => str(q, 200)).filter(Boolean).slice(0, 20),
    products,
  };
}

// Bakiye/giriş hatasında 1 saat denenmez: her soru aynı hatayı beklemesin, OpenAI API'ye düşülür.
let offUntil = 0;
export const scraperAvailable = () => !!(process.env.DATAFORSEO_LOGIN && process.env.DATAFORSEO_PASSWORD) && Date.now() > offUntil;

/** Proje ülkesi + dili (varsayılan Türkiye/Türkçe); web araması zorlanır (kaynak ve ürün kartı gelsin). */
export async function scrapeChatGpt(prompt: string, country?: { location: number; language: string }): Promise<ScrapedAnswer> {
  const auth = Buffer.from(`${process.env.DATAFORSEO_LOGIN}:${process.env.DATAFORSEO_PASSWORD}`).toString("base64");
  const r = await fetch("https://api.dataforseo.com/v3/ai_optimization/chat_gpt/llm_scraper/live/advanced", {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: JSON.stringify([{ keyword: prompt.slice(0, 2000), location_code: country?.location ?? 2792, language_code: country?.language ?? "tr", force_web_search: true }]),
    signal: AbortSignal.timeout(130_000),
  });
  const j = await r.json().catch(() => ({}));
  const task = j.tasks?.[0];
  const code = task?.status_code ?? j.status_code;
  if (r.status === 401 || j.status_code === 40100 || code === 40200 || /verify|balance|funds/i.test(String(task?.status_message ?? j.status_message ?? ""))) {
    offUntil = Date.now() + 60 * 60 * 1000;
    throw new Error(`DataForSEO ChatGPT: ${task?.status_message ?? j.status_message ?? `HTTP ${r.status}`}`);
  }
  if (!r.ok || code !== 20000 || !task?.result?.[0]) throw new Error(`DataForSEO ChatGPT: ${task?.status_message ?? j.status_message ?? `HTTP ${r.status}`}`);
  return parseScraperResult(task.result[0]);
}
