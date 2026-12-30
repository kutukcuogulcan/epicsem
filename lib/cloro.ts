import type { AioRef, ParsedSerp } from "./aio";

/**
 * cloro: ChatGPT, Gemini ve Google (AI Özeti dahil) cevaplarını gerçek arayüzden getirir (giriş yapmamış kullanıcı, seçilen ülke).
 * Belge: cloro.com/docs/skill.md · Kredi: ChatGPT 5, Gemini 4, Google + AI Özeti 5. Hatalı / reddedilen istek ücretlendirilmez.
 */
export const cloroAvailable = () => Boolean(process.env.CLORO_API_KEY);

// Planın eşzamanlı istek sınırı (ücretsiz plan 1): ilk cevaptaki X-Concurrency-Limit ile güncellenir, fazlası sırada bekler.
let limit = 1;
let active = 0;
let waiting: (() => void)[] = [];

export async function cloroCall(path: "chatgpt" | "gemini" | "google", body: Record<string, unknown>): Promise<any> {
  while (active >= limit) await new Promise<void>((r) => waiting.push(r));
  active++;
  try {
    for (let attempt = 0; ; attempt++) {
      const r = await fetch(`https://api.cloro.dev/v1/monitor/${path}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.CLORO_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(300_000), // cloro: istemci en az 300 sn beklemeli
      });
      const max = Number(r.headers.get("x-concurrency-limit"));
      if (max > 0) limit = max;
      const j = await r.json().catch(() => ({}));
      if (r.ok && j?.success !== false) return j.result;
      if ((r.status === 429 || r.status >= 500) && attempt < 3) {
        await new Promise((s) => setTimeout(s, (Number(r.headers.get("retry-after")) || 5 * (attempt + 1)) * 1000));
        continue;
      }
      const code = j?.error?.code;
      throw new Error(`cloro: ${code === "INSUFFICIENT_CREDITS" ? "kredi bitti" : code === "BILLING_SUSPENDED" ? "ödeme gecikti, hesap durdu" : r.status === 401 ? "anahtar geçersiz (CLORO_API_KEY)" : j?.error?.message ?? `HTTP ${r.status}`}`);
    }
  } finally {
    active--;
    const w = waiting;
    waiting = [];
    w.forEach((f) => f());
  }
}

const arr = (x: unknown): any[] => (Array.isArray(x) ? x : []);
const urls = (list: any[]) => [...new Set(list.map((x) => String(x?.url ?? "")).filter((u) => /^https?:\/\//i.test(u)))];
const host = (u: string) => u.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");

/** ChatGPT / Gemini sonucu → GEO motor cevabı (metin, kaynaklar, okunan sayfalar, arama sorguları). */
export function parseCloroAnswer(r: any): { text: string; model: string; sources: string[]; retrieved: string[]; queries: string[] } {
  return {
    text: String(r?.markdown || r?.text || ""),
    model: typeof r?.model === "string" ? r.model : "",
    sources: urls([...arr(r?.sources), ...arr(r?.citationPills)]),
    retrieved: urls(arr(r?.searchedPages)).slice(0, 40),
    queries: arr(r?.searchQueries).map(String).filter(Boolean).slice(0, 20),
  };
}

/** Google sonucu (include.aioverview) → AI Özeti sayfasının ve GEO'nun ortak biçimi. */
export function parseCloroSerp(r: any): ParsedSerp {
  const aio = r?.aioverview;
  const refs: AioRef[] = [];
  const seen = new Set<string>();
  for (const s of arr(aio?.sources)) {
    const url = String(s?.url ?? "");
    const domain = host(url);
    if (!domain || seen.has(url)) continue;
    seen.add(url);
    refs.push({ domain, url, title: String(s?.label ?? "") });
  }
  const aioText = String(aio?.markdown || aio?.text || "").trim();
  const organic = arr(r?.organicResults)
    .map((o) => ({ rank: Number(o?.position) || 0, domain: host(String(o?.link ?? "")), url: String(o?.link ?? "") }))
    .filter((o) => o.rank > 0);
  return { hasAio: !!aioText || refs.length > 0, aioText, refs, organic };
}

/** Google araması + AI Özeti (5 kredi). */
export async function cloroSerp(keyword: string, c: { iso: string; language: string }): Promise<ParsedSerp> {
  return parseCloroSerp(await cloroCall("google", { query: keyword, country: c.iso.toUpperCase(), hl: c.language, device: "desktop", include: { aioverview: { markdown: true } } }));
}
