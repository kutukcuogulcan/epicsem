import type { GeoRunResult } from "../types";
import { classifyDomain, isRetailSource } from "./source-type.ts";

/**
 * Takip edilmeyen olası rakipler (Maya/Peec "untracked brands" gibi), AI'sız: son testte AI cevaplarının kaynak
 * gösterdiği şirket siteleri (haber, forum, referans, resmi kurum, mağaza değil) ve adlarının cevap metninde geçmesi.
 * shortcut: yalnızca sitesi kaynak gösterilen markalar bulunur; hiç kaynak gösterilmeden anılan marka kaçar.
 */
export interface CompetitorSuggestion {
  name: string;
  domain: string;
  /** Kaynak gösterildiği cevap sayısı. */
  cited: number;
  /** Adının metinde geçtiği cevap sayısı. */
  mentioned: number;
}

const host = (u: string) => {
  try {
    return new URL(u).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
};
const clean = (d: string) => d.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
/** "royal-canin.com.tr" → "Royal Canin" (alt alan adı atılır: shop.marka.com → Marka). */
export const nameOf = (domain: string) => {
  const parts = domain.split(".");
  const tld2 = parts.length > 2 && /^(com|org|net|gov|edu|co|gen|biz|web)$/.test(parts[parts.length - 2]);
  const label = parts[parts.length - (tld2 ? 3 : 2)] ?? parts[0];
  return label.split(/[-_]/).filter(Boolean).map((w) => w[0].toLocaleUpperCase("tr") + w.slice(1)).join(" ");
};

export function suggestCompetitors(runs: GeoRunResult[], ownDomain: string, tracked: string[], limit = 6, ownNames: string[] = []): CompetitorSuggestion[] {
  const own = clean(ownDomain);
  // Markanın başka ülke sitesi (marka.com ↔ marka.com.tr) ve alt markaları rakip değildir.
  const ownLabels = new Set([nameOf(own), ...ownNames].map((n) => n.toLocaleLowerCase("tr").replace(/[^\p{L}\p{N}]/gu, "")));
  const skip = [own, ...tracked.map(clean)].filter(Boolean);
  const isSkipped = (d: string) => skip.some((s) => d === s || d.endsWith(`.${s}`) || s.endsWith(`.${d}`));
  const by = new Map<string, { urls: string[]; answers: Set<number> }>();
  runs.forEach((r, i) => {
    for (const c of r.citations ?? []) {
      const d = host(c.url);
      if (!d || c.isOwnDomain || isSkipped(d)) continue;
      const e = by.get(d) ?? { urls: [], answers: new Set<number>() };
      e.urls.push(c.url);
      e.answers.add(i);
      by.set(d, e);
    }
  });
  const out: CompetitorSuggestion[] = [];
  for (const [domain, e] of by) {
    if (e.answers.size < 2) continue;
    // .org / .edu: dernek, kurum, standart kuruluşu → bilgi kaynağı, rakip değil.
    if (/\.(org|edu)(\.[a-z]{2})?$/.test(domain) || classifyDomain(domain, own, []) !== "Corporate" || isRetailSource(domain, e.urls)) continue;
    const name = nameOf(domain);
    if (ownLabels.has(name.toLocaleLowerCase("tr").replace(/[^\p{L}\p{N}]/gu, ""))) continue;
    // Ad cümle ortasında büyük harfle (marka olarak) geçmeli: cümle/madde/başlık başındaki "Ekspertiz raporu…" sayılmaz,
    // yoksa "ekspertiz.app" sıradan "ekspertiz" kelimesiyle rakip sanılır. Hiç geçmeyen site bilgi kaynağıdır.
    const re = new RegExp(`(^|[^\\p{L}])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "[\\s-]?")}(?=[^\\p{L}]|$)`, "gu");
    const midSentence = (t: string) => [...t.matchAll(re)].some((m) => !/(^|[.!?:\n#*>|-]|\d\.)\s*$/.test(t.slice(0, m.index! + m[1].length)));
    if (!runs.some((r) => midSentence(r.responseText ?? ""))) continue;
    const once = new RegExp(re.source, "u");
    const mentioned = runs.filter((r) => once.test(r.responseText ?? "")).length;
    if (name.length < 3 || mentioned === 0) continue;
    out.push({ name, domain, cited: e.answers.size, mentioned });
  }
  return out.sort((a, b) => b.mentioned + b.cited - (a.mentioned + a.cited)).slice(0, limit);
}
