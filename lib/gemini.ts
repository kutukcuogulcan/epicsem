/**
 * Gemini çağrıları için ortak yardımcı. Google eski modelleri yeni anahtarlara kapatıyor
 * ("models/gemini-2.5-flash is no longer available to new users" → 404). Bu yüzden sabit bir
 * model adı yerine sırayla dener: GEMINI_MODEL (varsa) → istenen model → güncel yedekler.
 * Kapalı çıkan model süreç boyunca bir daha denenmez.
 */

// "-latest" takma adları Google'ın o anki güncel modeline gider (yeni anahtarlarda eski model adları kapanabiliyor).
const FALLBACKS = ["gemini-2.5-flash", "gemini-3.8-flash", "gemini-flash-latest", "gemini-flash-lite-latest"];
const unavailable = new Set<string>();
// Son çalışan model önce denenir: ücretsiz katmanda kotasız/yoğun modelleri her soruda baştan denemek dakikalar sürüyor.
let lastGood: string | null = null;

export function geminiModelCandidates(preferred?: string): string[] {
  const list = [lastGood, process.env.GEMINI_MODEL, preferred, ...FALLBACKS].filter((m): m is string => Boolean(m));
  return [...new Set(list)].filter((m) => !unavailable.has(m));
}

/** generateContent çağırır; model kapalıysa (404) sıradakine geçer. Başarılı yanıtın JSON'u ve kullanılan model döner. */
export async function geminiGenerate(body: unknown, opts: { preferred?: string; signal?: AbortSignal } = {}): Promise<{ data: any; model: string }> {
  const key = process.env.GOOGLE_AI_API_KEY ?? "";
  let lastErr = "Gemini modeli bulunamadı";
  for (const model of geminiModelCandidates(opts.preferred)) {
    // Model başına 45 sn: Google bazen cevapsız bekletiyor; takılırsa sıradaki model denenir.
    const timeout = AbortSignal.timeout(45_000);
    let res: Response;
    try {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify(body),
        signal: opts.signal ? AbortSignal.any([opts.signal, timeout]) : timeout,
      });
    } catch (e) {
      if (opts.signal?.aborted) throw e;
      lastErr = `Google AI: ${model} 45 sn içinde cevap vermedi`;
      console.warn(`[gemini] ${lastErr}`);
      continue;
    }
    if (res.status === 404) {
      unavailable.add(model);
      lastErr = `Google AI API error: 404 ${(await res.text()).slice(0, 200)}`;
      continue;
    }
    // 429: bu modelin (ücretsiz katmanda) kotası yok/bitti; 500/503: model o an yoğun. Sıradaki model denenir, kalıcı işaretlenmez.
    if (res.status === 429 || res.status === 500 || res.status === 503) {
      lastErr = `Google AI API error: ${res.status} ${(await res.text()).slice(0, 300)}`;
      continue;
    }
    if (!res.ok) throw new Error(`Google AI API error: ${res.status} ${(await res.text()).slice(0, 300)}`);
    lastGood = model;
    return { data: await res.json(), model };
  }
  throw new Error(lastErr);
}
