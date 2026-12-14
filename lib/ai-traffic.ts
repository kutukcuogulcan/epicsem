/**
 * AI trafiği (Peec / Citeme "AI traffic" gibi): GA4'te ChatGPT, Perplexity, Gemini, Copilot, Claude… kaynaklı oturumlar.
 * Saf kısım: kaynak → motor eşleşmesi, GA4 istek gövdeleri ve satırların özete çevrilmesi.
 */

export const AI_ENGINES: { name: string; re: RegExp }[] = [
  { name: "ChatGPT", re: /(^|\.)(chatgpt\.com|chat\.openai\.com|openai\.com)$|^chatgpt/i },
  { name: "Perplexity", re: /(^|\.)perplexity\.ai$|^perplexity/i },
  { name: "Gemini", re: /(^|\.)(gemini\.google\.com|bard\.google\.com)$|^gemini/i },
  { name: "Copilot", re: /(^|\.)copilot\.microsoft\.com$|^copilot/i },
  { name: "Claude", re: /(^|\.)claude\.ai$|^claude/i },
  { name: "DeepSeek", re: /(^|\.)(chat\.)?deepseek\.com$/i },
  { name: "Grok", re: /(^|\.)(grok\.com|x\.ai)$/i },
  { name: "Meta AI", re: /(^|\.)meta\.ai$/i },
  { name: "Mistral", re: /(^|\.)chat\.mistral\.ai$/i },
];

/** GA4 sessionSource değeri hangi AI motoru? Değilse null. */
export function engineOf(source: string): string | null {
  const s = source.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  return AI_ENGINES.find((e) => e.re.test(s))?.name ?? null;
}

/** GA4 tarafında süzme: kaynak adı bu ifadeyle eşleşen oturumlar (sonra engineOf ile kesin eşleştirilir). */
export const SOURCE_REGEX = "chatgpt|openai|perplexity|gemini\\.google|bard\\.google|copilot\\.microsoft|claude\\.ai|deepseek|grok\\.com|x\\.ai|meta\\.ai|mistral";

export function ga4AiReportBody(days: number) {
  return {
    dateRanges: [{ startDate: `${days}daysAgo`, endDate: "today" }],
    dimensions: [{ name: "sessionSource" }, { name: "landingPagePlusQueryString" }, { name: "date" }],
    metrics: [{ name: "sessions" }, { name: "keyEvents" }],
    dimensionFilter: { filter: { fieldName: "sessionSource", stringFilter: { matchType: "PARTIAL_REGEXP", value: SOURCE_REGEX, caseSensitive: false } } },
    limit: 10000,
  };
}

export function ga4TotalBody(days: number) {
  return { dateRanges: [{ startDate: `${days}daysAgo`, endDate: "today" }], metrics: [{ name: "sessions" }, { name: "keyEvents" }] };
}

/** GA4'te en çok oturum alan alan adları: mülkün hangi siteye ait olduğunu doğrulamak için. */
export function ga4HostsBody(days: number) {
  return { dateRanges: [{ startDate: `${days}daysAgo`, endDate: "today" }], dimensions: [{ name: "hostName" }], metrics: [{ name: "sessions" }], limit: 10 };
}

/** GA4 mülkü bu projenin sitesine mi ait? (Hesaptaki tek GA4 bağlantısı başka müşterinin raporuna düşmesin.) */
export function hostMatches(hosts: string[], domain: string): boolean {
  const own = domain.toLowerCase().replace(/^www\./, "");
  return hosts.some((h) => {
    const x = h.toLowerCase().replace(/^www\./, "");
    return x === own || x.endsWith(`.${own}`);
  });
}

export interface AiTrafficRow {
  source: string;
  page: string;
  date: string; // YYYYMMDD
  sessions: number;
  keyEvents: number;
}

export interface AiTrafficReport {
  sessions: number;
  keyEvents: number;
  /** Bütün sitedeki oturumlar içinde AI payı (0-1); toplam bilinmiyorsa null. */
  share: number | null;
  engines: { name: string; sessions: number; keyEvents: number }[];
  pages: { page: string; sessions: number; keyEvents: number; engines: string[] }[];
  daily: { date: string; sessions: number }[];
}

/** GA4 satırları → özet; AI motoruyla eşleşmeyen kaynaklar (süzgeçten kaçan) atılır. */
export function summarizeAiTraffic(rows: AiTrafficRow[], totalSessions: number | null): AiTrafficReport {
  const eng = new Map<string, { sessions: number; keyEvents: number }>();
  const pages = new Map<string, { sessions: number; keyEvents: number; engines: Set<string> }>();
  const daily = new Map<string, number>();
  let sessions = 0;
  let keyEvents = 0;
  for (const r of rows) {
    const e = engineOf(r.source);
    if (!e) continue;
    sessions += r.sessions;
    keyEvents += r.keyEvents;
    const a = eng.get(e) ?? { sessions: 0, keyEvents: 0 };
    a.sessions += r.sessions;
    a.keyEvents += r.keyEvents;
    eng.set(e, a);
    const p = pages.get(r.page) ?? { sessions: 0, keyEvents: 0, engines: new Set<string>() };
    p.sessions += r.sessions;
    p.keyEvents += r.keyEvents;
    p.engines.add(e);
    pages.set(r.page, p);
    daily.set(r.date, (daily.get(r.date) ?? 0) + r.sessions);
  }
  return {
    sessions,
    keyEvents,
    share: totalSessions ? sessions / totalSessions : null,
    engines: [...eng.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.sessions - a.sessions),
    pages: [...pages.entries()].map(([page, v]) => ({ page, sessions: v.sessions, keyEvents: v.keyEvents, engines: [...v.engines] })).sort((a, b) => b.sessions - a.sessions).slice(0, 25),
    daily: [...daily.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, s]) => ({ date: `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`, sessions: s })),
  };
}

/** GA4 runReport yanıtı → satırlar (boyut sırası ga4AiReportBody ile aynı). */
export function parseGa4Rows(j: { rows?: { dimensionValues?: { value?: string }[]; metricValues?: { value?: string }[] }[] }): AiTrafficRow[] {
  return (j.rows ?? []).map((r) => ({
    source: r.dimensionValues?.[0]?.value ?? "",
    page: r.dimensionValues?.[1]?.value ?? "",
    date: r.dimensionValues?.[2]?.value ?? "",
    sessions: Number(r.metricValues?.[0]?.value ?? 0),
    keyEvents: Number(r.metricValues?.[1]?.value ?? 0),
  }));
}

/** Sayfa başına AI oturumu (Site Denetimi "Sayfalar" sütunu): GA4 açılış yolu → site adresi; sorgu dizesi atılır. */
export function aiSessionsByPage(rows: AiTrafficRow[], site: string): { url: string; sessions: number }[] {
  const m = new Map<string, number>();
  for (const r of rows) {
    if (!engineOf(r.source) || !r.page.startsWith("/")) continue;
    const url = `https://${site}${r.page.replace(/[?#].*$/, "")}`;
    m.set(url, (m.get(url) ?? 0) + r.sessions);
  }
  return [...m.entries()].map(([url, sessions]) => ({ url, sessions }));
}
