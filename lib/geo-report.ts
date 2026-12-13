import type { GeoRunResult } from "../types";
import { analyzeRun, cleanDomain, writeGapHref, type BrandRef } from "./geo-loss.ts";
import { confidenceOf, type Confidence } from "./sample-size.ts";
import { buildPerception, type PerceptionTerm } from "./brand-perception.ts";
import { trLower } from "./text-match.ts";

/**
 * "AI neden seni önermiyor?" raporu — son GEO testinin cevaplarından kodla üretilir (AI yok):
 * kaybedilen sorular (motor motor kim kazandı), AI'ın aramaları, AI'ın baktığı ama seni anmayan
 * kaynaklar, marka algısı ve öncelikli işler. Uydurma yok: her satır gerçek bir cevaba dayanır.
 */

export interface LostQuestion {
  question: string;
  lost: number;
  total: number;
  engines: { engine: string; status: "won" | "mentioned" | "lost" | "empty"; winner: string | null; rank: number | null }[];
  searches: string[];
  sources: string[];
}

export interface GeoReport {
  answers: number;
  engines: string[];
  questions: number;
  visibility: number;
  winRate: number;
  confidence: Confidence | null;
  brands: { name: string; own: boolean; visibility: number; firsts: number }[];
  /** Konu bazında (en zayıftan güçlüye): senin görünürlüğün, ilk sıra oranın ve konuda en çok anılan rakip. */
  topics: { topic: string; answers: number; visibility: number; winRate: number; leader: { name: string; visibility: number } | null }[];
  /** AI motoruna göre (en zayıftan güçlüye): senin görünürlüğün ve ilk sıra oranın. Eski kayıtlarda yok. */
  byEngine?: { engine: string; answers: number; visibility: number; winRate: number }[];
  lost: LostQuestion[];
  /** Gerçek cevaplardan alıntı: en fazla 1 kazanılan (sen ilk sırada) + 2 kaybedilen (rakip ilk sırada, sen yoksun). Eski kayıtlarda yok. */
  quotes?: { question: string; engine: string; won: boolean; brand: string; text: string }[];
  wonQuestions: string[];
  gapSources: { domain: string; count: number; rivals: string[] }[];
  ownCitedIn: number;
  /** Kaynak gösteren cevap sayısı; 0 ise motorlar web'e bakmadan (eğitim verisinden) cevaplamış demektir. */
  sourcedAnswers: number;
  /** En çok ilk sırada çıkan rakip: senin önüne geçtiği cevaplar ve AI'ın kaynak gösterdiği sayfaları. */
  leader: { name: string; firsts: number; aheadIn: number; citedIn: number; ahead: { question: string; engine: string; ownRank: number | null }[]; pages: { url: string; count: number }[] } | null;
  perception: { positives: PerceptionTerm[]; negatives: PerceptionTerm[] };
  /** href: işi başlatan sayfa (yazı editörü, karşılaştırma, kaynaklar). */
  actions: { title: string; why: string; href?: string }[];
}

/** Bir işin bağlantı metni (href'in gittiği sayfaya göre). */
export const actionLabel = (href: string) => (href.startsWith("/editor") ? "Yazısını yaz →" : href.startsWith("/geo/karsilastir") ? "Sayfaları karşılaştır →" : "Ulaşma planı →");

/** OpenAI linklere ?utm_source=openai ekler; aynı sayfa tek sayılsın. */
const noUtm = (u: string) => u.replace(/([?&])utm_[^=&]+=[^&]*/g, "$1").replace(/[?&]+$/, "").replace(/\?&/, "?");

export function buildGeoReport(runs: GeoRunResult[], own: BrandRef, rivals: BrandRef[]): GeoReport {
  const real = runs.filter((r) => r.responseText);
  const analyzed = real.map((r) => ({ r, a: analyzeRun(r, own, rivals) }));
  const hits = analyzed.filter((x) => x.a.status === "won" || x.a.status === "mentioned").length;
  const wins = analyzed.filter((x) => x.a.status === "won").length;
  const n = analyzed.length || 1;

  // Marka tablosu: her marka kaç cevapta anıldı, kaçında ilk sırada.
  const all = [own, ...rivals.filter((b) => b.name)];
  const brands = all
    .map((b, i) => {
      let vis = 0;
      let firsts = 0;
      for (const { a } of analyzed) {
        if (i === 0) {
          if (a.ownRank) vis++;
          if (a.ownRank === 1) firsts++;
        } else {
          const rv = a.rivals.find((x) => x.name === b.name);
          if (rv) vis++;
          if (rv && rv.rank === 1) firsts++;
        }
      }
      return { name: b.name, own: i === 0, visibility: vis / n, firsts };
    })
    .sort((x, y) => y.visibility - x.visibility);

  // Konu bazında
  const byT = new Map<string, typeof analyzed>();
  for (const x of analyzed) byT.set(x.r.topic || "Genel", [...(byT.get(x.r.topic || "Genel") ?? []), x]);
  const topics = [...byT.entries()]
    .map(([topic, xs]) => {
      const count = new Map<string, number>();
      for (const { a } of xs) for (const rv of a.rivals) count.set(rv.name, (count.get(rv.name) ?? 0) + 1);
      const top = [...count.entries()].sort((a, b) => b[1] - a[1])[0];
      return {
        topic,
        answers: xs.length,
        visibility: xs.filter((x) => x.a.ownRank).length / xs.length,
        winRate: xs.filter((x) => x.a.ownRank === 1).length / xs.length,
        leader: top ? { name: top[0], visibility: top[1] / xs.length } : null,
      };
    })
    .sort((a, b) => a.visibility - b.visibility || a.winRate - b.winRate);

  const byE = new Map<string, typeof analyzed>();
  for (const x of analyzed) byE.set(x.r.engine, [...(byE.get(x.r.engine) ?? []), x]);
  const byEngine = [...byE.entries()]
    .map(([engine, xs]) => ({ engine, answers: xs.length, visibility: xs.filter((x) => x.a.ownRank).length / xs.length, winRate: xs.filter((x) => x.a.ownRank === 1).length / xs.length }))
    .sort((a, b) => a.visibility - b.visibility || a.winRate - b.winRate);

  const quotes = [
    ...analyzed.filter((x) => x.a.status === "won").map((x) => ({ x, b: own, won: true })),
    ...analyzed.filter((x) => x.a.status === "lost" && x.a.rivals[0]?.rank === 1).map((x) => ({ x, b: rivals.find((v) => v.name === x.a.rivals[0].name) ?? { name: x.a.rivals[0].name }, won: false })),
  ]
    .map(({ x, b, won }) => ({ question: x.r.promptText, engine: x.r.engine, won, brand: b.name, text: sentenceWith(x.r.responseText, [b.name, ...(("aliases" in b && b.aliases) || [])]) }))
    .filter((q): q is typeof q & { text: string } => !!q.text)
    .filter((q, i, all) => all.findIndex((o) => o.question === q.question) === i);
  const pickedQuotes = [...quotes.filter((q) => q.won).slice(0, 1), ...quotes.filter((q) => !q.won).slice(0, 2)];

  // Soru bazında
  const byQ = new Map<string, typeof analyzed>();
  for (const x of analyzed) byQ.set(x.r.promptText, [...(byQ.get(x.r.promptText) ?? []), x]);
  const lost: LostQuestion[] = [];
  const wonQuestions: string[] = [];
  for (const [question, xs] of byQ) {
    const lostN = xs.filter((x) => x.a.status === "lost" || x.a.status === "empty").length;
    if (!lostN) {
      wonQuestions.push(question);
      continue;
    }
    lost.push({
      question,
      lost: lostN,
      total: xs.length,
      engines: xs.map((x) => ({ engine: x.r.engine, status: x.a.status, winner: x.a.rivals[0]?.name ?? null, rank: x.a.ownRank })),
      searches: [...new Set(xs.flatMap((x) => x.r.searchQueries ?? []))].slice(0, 6),
      sources: [...new Set(xs.flatMap((x) => x.a.sources))].slice(0, 6),
    });
  }
  lost.sort((a, b) => b.lost / b.total - a.lost / a.total || b.lost - a.lost);

  // Kaybedilen cevaplarda AI'ın baktığı dış siteler (kendi ve rakip siteleri hariç)
  const skip = new Set([cleanDomain(own.domain), ...rivals.map((r) => cleanDomain(r.domain))].filter(Boolean));
  const gap = new Map<string, { count: number; rivals: Set<string> }>();
  for (const { a } of analyzed) {
    if (a.status !== "lost" && a.status !== "empty") continue;
    for (const s of a.sources) {
      if (skip.has(s)) continue;
      const e = gap.get(s) ?? { count: 0, rivals: new Set<string>() };
      e.count++;
      a.rivals.forEach((r) => e.rivals.add(r.name));
      gap.set(s, e);
    }
  }
  const gapSources = [...gap.entries()].map(([domain, e]) => ({ domain, count: e.count, rivals: [...e.rivals].slice(0, 3) })).sort((a, b) => b.count - a.count).slice(0, 8);
  const ownCitedIn = analyzed.filter((x) => x.a.ownCited).length;

  const top = brands.find((b) => !b.own && b.firsts > 0);
  let leader: GeoReport["leader"] = null;
  if (top) {
    const dom = cleanDomain(rivals.find((r) => r.name === top.name)?.domain ?? "");
    const rankOf = (a: (typeof analyzed)[number]["a"]) => a.rivals.find((x) => x.name === top.name)?.rank;
    const aheadX = analyzed.filter(({ a }) => rankOf(a) != null && (a.ownRank == null || rankOf(a)! < a.ownRank));
    const pages = new Map<string, number>();
    let citedIn = 0;
    for (const { r } of analyzed) {
      const urls = [...new Set(r.citations.filter((c) => dom && cleanDomain(c.domain || c.url) === dom).map((c) => noUtm(c.url)))];
      if (urls.length) citedIn++;
      urls.forEach((u) => pages.set(u, (pages.get(u) ?? 0) + 1));
    }
    leader = {
      name: top.name,
      firsts: top.firsts,
      aheadIn: aheadX.length,
      citedIn,
      ahead: aheadX.map(({ r, a }) => ({ question: r.promptText, engine: r.engine, ownRank: a.ownRank })).slice(0, 10),
      pages: [...pages.entries()].map(([url, count]) => ({ url, count })).sort((a, b) => b.count - a.count).slice(0, 8),
    };
  }

  const per = buildPerception(real, [own, ...rivals.slice(0, 5)])[0];
  const perception = { positives: per.terms.filter((t) => !t.negative).slice(0, 6), negatives: per.terms.filter((t) => t.negative).slice(0, 4) };

  // Öncelikli işler (veriden; her biri bir gerekçeyle)
  const actions: GeoReport["actions"] = [];
  for (const q of lost.slice(0, 3)) {
    const winners = [...new Set(q.engines.map((e) => e.winner).filter(Boolean))];
    actions.push({
      title: `"${q.question}" sorusunu doğrudan cevaplayan bir sayfa yayınla`,
      why: `${q.total} motorun ${q.lost} tanesinde anılmadın${winners.length ? `; öne çıkan: ${winners.join(", ")}` : ""}.${q.searches.length ? ` AI bunu ararken şunlara baktı: ${q.searches.slice(0, 3).join(" · ")}.` : ""}`,
      href: writeGapHref(q.question, own, q.engines.map((e) => ({ status: e.status, rivals: e.winner ? [{ name: e.winner, rank: 1 }] : [], sources: q.sources })), q.searches),
    });
  }
  if (gapSources.length)
    actions.push({
      title: `AI'ın baktığı sitelerde anıl: ${gapSources.slice(0, 3).map((s) => s.domain).join(", ")}`,
      why: `Kaybettiğin cevaplarda AI en çok bu kaynaklara dayandı; bu kaynaklarla yazılan cevaplarda markan anılmadı${gapSources[0].rivals.length ? `, ${gapSources[0].domain} kaynaklı cevaplarda ${gapSources[0].rivals.join(", ")} öne çıktı` : ""}.`,
      href: "/backlinks",
    });
  // Lider rakibin önde olduğu cevap sayısı kaybedilen cevaplardan fazlaysa asıl sorun sıralamadır: başa al.
  if (leader && leader.aheadIn && leader.citedIn > ownCitedIn)
    actions[leader.aheadIn > analyzed.length - hits ? "unshift" : "push"]({
      title: `${leader.name} sayfalarının karşılığını yayınla`,
      why: `${leader.name} ${leader.aheadIn} cevapta senden önce geldi; AI ${leader.citedIn} cevapta onun sitesini kaynak gösterdi, seninkini ${ownCitedIn} cevapta.${leader.pages.length ? ` En çok kaynak gösterilen sayfası: ${leader.pages[0].url}` : ""}`,
      href: leader.pages.length ? `/geo/karsilastir?rival=${encodeURIComponent(leader.pages[0].url)}` : undefined,
    });
  const sourcedAnswers = analyzed.filter((x) => x.a.sources.length).length;
  if (!ownCitedIn && sourcedAnswers)
    actions.push({ title: "Kendi siten hiç kaynak gösterilmedi", why: `Kaynak gösteren ${sourcedAnswers} cevabın hiçbirinde ${cleanDomain(own.domain)} kaynak olarak geçmedi: soruları cevap-önce, SSS ve kaynaklarla yanıtlayan sayfalar AI'ın alıntılayabileceği biçimde değil.` });
  if (perception.negatives.length)
    actions.push({ title: `Olumsuz algıyı kontrol et: ${perception.negatives.map((t) => `"${t.term}"`).join(", ")}`, why: "AI bu ifadeleri markanın geçtiği cümlelerde kullanıyor (cümlede başka markalar da olabilir; örneklere bak). Doğruysa çözümü anlatan, değilse düzelten içerik yayınla." });

  return {
    answers: analyzed.length,
    engines: [...new Set(real.map((r) => r.engine))],
    questions: byQ.size,
    visibility: hits / n,
    winRate: wins / n,
    confidence: confidenceOf(hits, analyzed.length),
    brands,
    topics,
    byEngine,
    lost,
    quotes: pickedQuotes,
    wonQuestions,
    gapSources,
    ownCitedIn,
    sourcedAnswers,
    leader,
    perception,
    actions: actions.slice(0, 6),
  };
}

/** Markanın ilk geçtiği cümle (markdown işaretleri atılmış, en fazla 260 karakter); bulunamazsa null.
 * shortcut: düz metin araması (alt marka dahil); yazımı farklı geçen marka atlanır, alıntı seçimi için yeterli. */
export function sentenceWith(text: string, names: string[]): string | null {
  const plain = text.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[*_#`>|]+/g, " ");
  const low = names.map(trLower).filter(Boolean);
  const parts = plain.split(/(?<=[.!?])\s+|\n+/).map((x) => x.replace(/\s+/g, " ").replace(/\s+([:;,.!?])/g, "$1").replace(/^[\s\-–•\d.)]+/, "").trim()).filter(Boolean);
  const i = parts.findIndex((x) => low.some((n) => trLower(x).includes(n)));
  // Başlık gibi kısa satırsa (ör. "Reflex Plus (Adult Maxi)") arkasındaki açıklama da alınır.
  const s = i < 0 ? null : parts[i].length < 60 && !/[.!?…]$/.test(parts[i]) && parts[i + 1] ? `${parts[i].replace(/:$/, "")}: ${parts[i + 1]}` : parts[i];
  return s ? (s.length > 260 ? `${s.slice(0, 257).trimEnd()}…` : s) : null;
}
