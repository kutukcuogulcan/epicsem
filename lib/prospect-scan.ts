import type { EngineId, GeoRunResult } from "../types";
import { brandMentioned, rankTrackedBrands } from "./text-match.ts";
import { sentenceWith } from "./geo-report.ts";

/** Toplu satış taraması: aynı sektör soruları bir kez sorulur, listedeki her firma aynı cevaplardan ölçülür. */
export interface Firm {
  name: string;
  domain: string;
}

const DOMAIN = /^(https?:\/\/)?(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+([/?#]\S*)?$/i;

function nameFromDomain(domain: string): string {
  const s = domain.split(".")[0].replace(/-/g, " ");
  return s.charAt(0).toLocaleUpperCase("tr") + s.slice(1);
}

/** "Firma Adı, alan.com" ya da yalnız "alan.com" satırları; alan adı olmayan satır ve tekrarlar atılır. */
export function parseFirms(text: string): Firm[] {
  const out = new Map<string, Firm>();
  for (const line of text.split(/\r?\n/)) {
    const parts = line.split(/[,;\t]/).map((s) => s.trim().replace(/^"(.*)"$/, "$1").trim()).filter(Boolean);
    const d = parts.find((p) => DOMAIN.test(p));
    if (!d) continue;
    const domain = d.replace(/^https?:\/\//i, "").replace(/^www\./i, "").split(/[/?#]/)[0].toLowerCase();
    if (!out.has(domain)) out.set(domain, { name: parts.find((p) => p !== d) ?? nameFromDomain(domain), domain });
  }
  return [...out.values()];
}

export interface FirmReport {
  firm: Firm;
  /** Toplam cevap (soru × motor). */
  answers: number;
  mentioned: number;
  /** Anıldığı cevaplardaki en iyi sıra (listedeki firmalar arasında). */
  bestRank: number | null;
  byEngine: { engine: EngineId; answers: number; mentioned: number }[];
  /** Listedeki diğer firmalardan anılanlar, çoktan aza (en fazla 5). */
  rivals: { name: string; mentioned: number }[];
  questions: { text: string; mentioned: boolean; leader: string | null }[];
  /** Firmanın anıldığı cümle; yoksa öndeki rakibin anıldığı cümle. */
  quote: { engine: EngineId; question: string; text: string; own: boolean } | null;
}

function ranksOf(r: GeoRunResult, firms: Firm[]): Map<string, number> {
  return rankTrackedBrands(r.responseText, firms, firms.length > 0 && brandMentioned(r.responseText, firms[0]));
}

export function firmReport(runs: GeoRunResult[], firms: Firm[], domain: string): FirmReport | null {
  const firm = firms.find((f) => f.domain === domain);
  if (!firm) return null;
  const ranks = runs.map((r) => ranksOf(r, firms));
  const hit = (i: number) => ranks[i].has(firm.name);
  const idx = runs.map((_, i) => i);
  const mine = idx.filter(hit);

  const engines = [...new Set(runs.map((r) => r.engine))];
  const rivals = firms
    .filter((f) => f.domain !== domain)
    .map((f) => ({ name: f.name, mentioned: ranks.filter((m) => m.has(f.name)).length }))
    .filter((x) => x.mentioned > 0)
    .sort((a, b) => b.mentioned - a.mentioned)
    .slice(0, 5);

  const questions = [...new Set(runs.map((r) => r.promptText))].map((text) => {
    const qi = idx.filter((i) => runs[i].promptText === text);
    const firsts = qi.map((i) => [...ranks[i]].find(([, n]) => n === 1)?.[0]).filter((n): n is string => !!n);
    const count = new Map<string, number>();
    firsts.forEach((n) => count.set(n, (count.get(n) ?? 0) + 1));
    const leader = [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    return { text, mentioned: qi.some(hit), leader };
  });

  const quoteFrom = (i: number, name: string, own: boolean) => {
    const text = sentenceWith(runs[i].responseText, [name]);
    return text ? { engine: runs[i].engine, question: runs[i].promptText, text, own } : null;
  };
  let quote: FirmReport["quote"] = null;
  for (const i of mine) if ((quote = quoteFrom(i, firm.name, true))) break;
  if (!quote && rivals[0]) for (const i of idx.filter((i) => ranks[i].has(rivals[0].name))) if ((quote = quoteFrom(i, rivals[0].name, false))) break;

  const positions = mine.map((i) => ranks[i].get(firm.name)!);
  return {
    firm,
    answers: runs.length,
    mentioned: mine.length,
    bestRank: positions.length ? Math.min(...positions) : null,
    byEngine: engines.map((engine) => ({ engine, answers: runs.filter((r) => r.engine === engine).length, mentioned: mine.filter((i) => runs[i].engine === engine).length })),
    rivals,
    questions,
    quote,
  };
}
