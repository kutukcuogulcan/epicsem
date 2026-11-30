import type { GeoRunResult } from "../types";

/**
 * YouTube görünürlüğü (Maya "social visibility" gibi): takip edilen sorular YouTube'da aranır, ilk videolarda kimin
 * kanalı var; ayrıca AI cevaplarının kaynak gösterdiği YouTube videoları. Saf kısım: sınıflama ve özet.
 */
export interface YtVideo {
  id: string;
  title: string;
  channel: string;
}
export type Owner = "sen" | "rakip" | "diğer";
export interface YtQuestion {
  question: string;
  videos: (YtVideo & { owner: Owner; brand: string | null })[];
  /** Kendi videonun en iyi sırası (1'den başlar), yoksa null. */
  ownRank: number | null;
}

const low = (s: string) => s.toLocaleLowerCase("tr").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const has = (text: string, name: string) => {
  const n = low(name);
  return n.length >= 2 && ` ${low(text)} `.includes(` ${n} `);
};

/** Kanal adında (yoksa başlıkta) hangi takip edilen marka geçiyor; kendi marka önce. */
export function ownerOf(v: YtVideo, own: string[], rivals: { name: string }[]): { owner: Owner; brand: string | null } {
  if (own.some((n) => has(v.channel, n))) return { owner: "sen", brand: own[0] };
  const r = rivals.find((x) => has(v.channel, x.name));
  if (r) return { owner: "rakip", brand: r.name };
  return { owner: "diğer", brand: null };
}

export function classifyResults(results: { question: string; videos: YtVideo[] }[], own: string[], rivals: { name: string }[]): YtQuestion[] {
  return results.map(({ question, videos }) => {
    const vs = videos.map((v) => ({ ...v, ...ownerOf(v, own, rivals) }));
    const i = vs.findIndex((v) => v.owner === "sen");
    return { question, videos: vs, ownRank: i >= 0 ? i + 1 : null };
  });
}

/** Özet: kendi videosunun çıktığı soru sayısı, rakip kanallar ve en çok çıkan kanallar. */
export function summarize(qs: YtQuestion[]) {
  const channels = new Map<string, { count: number; owner: Owner }>();
  for (const q of qs) for (const v of q.videos) channels.set(v.channel, { count: (channels.get(v.channel)?.count ?? 0) + 1, owner: v.owner });
  return {
    questions: qs.length,
    ownIn: qs.filter((q) => q.ownRank != null).length,
    rivalIn: qs.filter((q) => q.videos.some((v) => v.owner === "rakip")).length,
    topChannels: [...channels.entries()].sort((a, b) => b[1].count - a[1].count).slice(0, 8).map(([name, x]) => ({ name, ...x })),
  };
}

/** YouTube adresinden video kimliği (watch, youtu.be, shorts, embed); video değilse null. */
export function videoId(url: string): string | null {
  try {
    const u = new URL(url);
    const h = u.hostname.replace(/^(www|m)\./, "");
    if (h === "youtu.be") return u.pathname.slice(1, 12) || null;
    if (h !== "youtube.com") return null;
    if (u.pathname === "/watch") return u.searchParams.get("v");
    const m = u.pathname.match(/^\/(shorts|embed|live)\/([\w-]{6,})/);
    return m ? m[2] : null;
  } catch {
    return null;
  }
}

/** AI cevaplarının kaynak gösterdiği YouTube videoları: kimlik, kaç cevap, hangi sorular. */
export function citedVideos(runs: GeoRunResult[]): { id: string; url: string; answers: number; prompts: string[] }[] {
  const by = new Map<string, { id: string; url: string; answers: Set<number>; prompts: Set<string> }>();
  runs.forEach((r, i) => {
    for (const c of r.citations ?? []) {
      const id = videoId(c.url);
      if (!id) continue;
      const e = by.get(id) ?? { id, url: `https://www.youtube.com/watch?v=${id}`, answers: new Set<number>(), prompts: new Set<string>() };
      e.answers.add(i);
      e.prompts.add(r.promptText);
      by.set(id, e);
    }
  });
  return [...by.values()].map((e) => ({ id: e.id, url: e.url, answers: e.answers.size, prompts: [...e.prompts].slice(0, 3) })).sort((a, b) => b.answers - a.answers);
}
