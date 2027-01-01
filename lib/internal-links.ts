/**
 * İç Linkleme: son site taramasından az link alan sayfaları bulur ve her birine link verebilecek,
 * konusu yakın ve henüz link vermeyen sayfaları önerir. Başlık/H1 kelime örtüşmesiyle, AI yok.
 */
import type { BulkImportRow } from "../types";

const STOP = new Set("ve ile için en bir bu şu da de mi mı ne nasıl nedir neler hangi olan gibi daha çok her tüm sizin bizim the and for with of to in a how what your our".split(" "));
const norm = (u: string) => u.replace(/^https?:\/\/(www\.)?/i, "").replace(/[#?].*$/, "").replace(/\/+$/, "").toLowerCase();
const words = (s: string) =>
  new Set(
    s
      .toLocaleLowerCase("tr")
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOP.has(w))
  );
export const pageLabel = (r: BulkImportRow) => (r.h1 || r.title || r.url).split(/\s[|\-–]\s/)[0].trim();

export interface LinkTarget {
  url: string;
  label: string;
  inlinks: number;
  orphan: boolean;
  sources: { url: string; label: string; shared: string[] }[];
}

export function internalLinkPlan(rows: BulkImportRow[], maxTargets = 30) {
  const pages = rows.filter((r) => r.metrics && (r.statusCode ?? 200) < 300 && r.indexable !== false);
  const home = pages.find((r) => /^[^/]+\/?$/.test(norm(r.url)));
  // shortcut: tarayıcı sayfa başına en fazla 150 link saklıyor; çok linkli sayfada mevcut link görülmeyip yeniden önerilebilir.
  const linksTo = new Map(pages.map((r) => [r.url, new Set((r.metrics!.outLinks ?? []).filter((l) => !l.external).map((l) => norm(l.to)))]));
  const vocab = new Map(pages.map((r) => [r.url, words(`${r.title ?? ""} ${r.h1 ?? ""}`)]));
  // Sayfaların çoğunda geçen kelime (marka adı, "| Site" eki) konu benzerliği göstermez.
  const df = new Map<string, number>();
  for (const ws of vocab.values()) for (const w of ws) df.set(w, (df.get(w) ?? 0) + 1);
  const common = Math.max(2, pages.length * 0.4);
  for (const ws of vocab.values()) for (const w of ws) if (df.get(w)! > common) ws.delete(w);
  const weak = pages
    .filter((r) => r !== home && (r.metrics!.orphan || r.metrics!.inlinks <= 1))
    .sort((a, b) => Number(b.metrics!.orphan) - Number(a.metrics!.orphan) || a.metrics!.inlinks - b.metrics!.inlinks || (b.wordCount ?? 0) - (a.wordCount ?? 0));
  const targets: LinkTarget[] = weak.slice(0, maxTargets).map((t) => {
    const tw = vocab.get(t.url)!;
    const sources = pages
      .filter((s) => s.url !== t.url && !linksTo.get(s.url)!.has(norm(t.url)))
      .map((s) => ({ s, shared: [...vocab.get(s.url)!].filter((w) => tw.has(w)) }))
      .filter((x) => x.shared.length > 0)
      .sort((a, b) => b.shared.length - a.shared.length || b.s.metrics!.inlinks - a.s.metrics!.inlinks)
      .slice(0, 3)
      .map(({ s, shared }) => ({ url: s.url, label: pageLabel(s), shared: shared.slice(0, 4) }));
    return { url: t.url, label: pageLabel(t), inlinks: t.metrics!.inlinks, orphan: t.metrics!.orphan, sources };
  });
  return {
    pages: pages.length,
    orphans: pages.filter((r) => r.metrics!.orphan).length,
    weak: weak.length,
    avgInlinks: pages.length ? Math.round((pages.reduce((s, r) => s + r.metrics!.inlinks, 0) / pages.length) * 10) / 10 : null,
    targets,
  };
}
