/**
 * Gerçek kullanıcı hızı (Chrome UX Report, son 28 gün, mobil p75). Anahtar: kullanıcının PageSpeed entegrasyonu ya da
 * GOOGLE_PSI_API_KEY; Google Cloud projesinde "Chrome UX Report API" açık olmalı. Trafiği az sayfada veri yoktur (404).
 */
export interface FieldSpeed {
  lcpMs: number | null;
  inpMs: number | null;
  cls: number | null;
}

const p75 = (m: any): number | null => {
  const v = Number(m?.percentiles?.p75);
  return Number.isFinite(v) ? v : null;
};

export function parseCrux(j: any): FieldSpeed {
  const m = j?.record?.metrics ?? {};
  return { lcpMs: p75(m.largest_contentful_paint), inpMs: p75(m.interaction_to_next_paint), cls: p75(m.cumulative_layout_shift) };
}

/** null: bu sayfa için CrUX verisi yok (az trafik). */
export async function cruxForUrl(url: string, key: string): Promise<FieldSpeed | null> {
  const r = await fetch(`https://chromeuxreport.googleapis.com/v1/records:queryRecord?key=${encodeURIComponent(key)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, formFactor: "PHONE", metrics: ["largest_contentful_paint", "interaction_to_next_paint", "cumulative_layout_shift"] }),
    signal: AbortSignal.timeout(15_000),
  });
  if (r.status === 404) return null;
  const j = await r.json().catch(() => ({}));
  if (r.status === 400 || r.status === 403) throw new Error(`Chrome UX Report: ${j?.error?.message ?? `HTTP ${r.status}`} (anahtarın projesinde "Chrome UX Report API" açık olmalı)`);
  if (!r.ok) throw new Error(`Chrome UX Report: HTTP ${r.status}`);
  return parseCrux(j);
}
