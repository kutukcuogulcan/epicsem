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

export function suggestCompetitors(runs: GeoRunResult[], ownDomain: string, tracked: string[], limit = 6): CompetitorSuggestion[] {
  const own = clean(ownDomain);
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
    if (classifyDomain(domain, own, []) !== "Corporate" || isRetailSource(domain, e.urls)) continue;
    const name = nameOf(domain);
    const re = new RegExp(`(^|[^\\p{L}])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "[\\s-]?")}([^\\p{L}]|$)`, "iu");
    const mentioned = runs.filter((r) => re.test(r.responseText ?? "")).length;
    // Adı metinde hiç geçmeyen site rakip değil, bilgi kaynağıdır (ör. bir blog).
    if (name.length < 3 || mentioned === 0) continue;
    out.push({ name, domain, cited: e.answers.size, mentioned });
  }
  return out.sort((a, b) => b.mentioned + b.cited - (a.mentioned + a.cited)).slice(0, limit);
}
