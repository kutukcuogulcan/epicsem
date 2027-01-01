/**
 * Kelime Trendleri: Keyword Planner'ın (generateKeywordHistoricalMetrics) aylık hacim cevabını okur ve
 * mevsimselliği çıkarır. Saf fonksiyonlar; ağ çağrısı lib/integrations.ts içinde.
 */

const MONTHS = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
export const MONTH_TR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

export interface KeywordTrend {
  keyword: string;
  avg: number | null;
  /** Son 12 ay, eskiden yeniye: "2026-01" biçiminde ay ve aylık arama. */
  months: { ym: string; searches: number }[];
}

export function parseHistoricalMetrics(j: any): KeywordTrend[] {
  return (j?.results ?? []).map((x: any) => ({
    keyword: String(x.text ?? ""),
    avg: x.keywordMetrics?.avgMonthlySearches != null ? Number(x.keywordMetrics.avgMonthlySearches) : null,
    months: (x.keywordMetrics?.monthlySearchVolumes ?? [])
      .map((m: any) => ({ i: MONTHS.indexOf(String(m.month)), year: Number(m.year), searches: Number(m.monthlySearches ?? 0) }))
      .filter((m: any) => m.i >= 0 && m.year > 0)
      .map((m: any) => ({ ym: `${m.year}-${String(m.i + 1).padStart(2, "0")}`, searches: m.searches }))
      .sort((a: any, b: any) => a.ym.localeCompare(b.ym))
      .slice(-12),
  }));
}

export interface Seasonality {
  peak: string | null;
  low: string | null;
  /** Son 3 ayın önceki 3 aya göre değişimi (%); veri yoksa null. */
  change3m: number | null;
  /** En yüksek ay en düşüğün en az 2 katıysa mevsimsel sayılır. */
  seasonal: boolean;
}

const monthName = (ym: string) => `${MONTH_TR[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;

export function seasonality(months: KeywordTrend["months"]): Seasonality {
  if (!months.length) return { peak: null, low: null, change3m: null, seasonal: false };
  const max = months.reduce((a, b) => (b.searches > a.searches ? b : a));
  const min = months.reduce((a, b) => (b.searches < a.searches ? b : a));
  const sum = (xs: typeof months) => xs.reduce((s, m) => s + m.searches, 0);
  const last = sum(months.slice(-3));
  const prev = months.length >= 6 ? sum(months.slice(-6, -3)) : 0;
  return {
    peak: monthName(max.ym),
    low: monthName(min.ym),
    change3m: prev > 0 ? Math.round(((last - prev) / prev) * 100) : null,
    seasonal: max.searches >= 2 * Math.max(min.searches, 1) && max.searches >= 50,
  };
}

/** "a, b\nc" → en fazla 10 benzersiz kelime. */
export function parseKeywordList(text: string): string[] {
  return [...new Set(text.split(/[\n,]/).map((s) => s.trim().toLocaleLowerCase("tr")).filter((s) => s.length >= 2 && s.length <= 80))].slice(0, 10);
}
