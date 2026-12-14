import type { EngineId, GeoRunResult } from "../types";
import { brandSentiment, buildPerception } from "./brand-perception.ts";
import { sentenceWith } from "./geo-report.ts";
import { brandMentioned } from "./text-match.ts";

/** İtibar taraması: AI'a markanın güvenilirliği ve şikâyetleri sorulur; ne dediği ve hangi yorum/şikâyet sitelerine dayandığı. */
export interface Brand {
  name: string;
  domain: string;
  aliases?: string[];
}

/** Markanın adıyla sorulan itibar soruları (marka adı soruda geçer; GEO görünürlük ölçümüne karışmaz). */
export function reputationQuestions(name: string): string[] {
  return [`${name} güvenilir mi?`, `${name} hakkında şikayetler neler?`, `${name} müşteri yorumları nasıl, müşteriler memnun mu?`, `Rakipleriyle karşılaştırınca ${name} tercih edilmeli mi?`];
}

export type ReviewKind = "complaint" | "community" | "marketplace" | "review" | "own" | "other";

export const REVIEW_KIND_LABEL: Record<ReviewKind, string> = {
  complaint: "Şikâyet sitesi",
  community: "Forum / sosyal",
  marketplace: "Pazar yeri",
  review: "Yorum / inceleme sitesi",
  own: "Kendi siteniz",
  other: "Diğer",
};

const KIND_HOSTS: [ReviewKind, string[]][] = [
  ["complaint", ["sikayetvar.com", "trustpilot.com", "sikayetim.com", "sikayethane.com"]],
  ["community", ["eksisozluk.com", "donanimhaber.com", "reddit.com", "instagram.com", "youtube.com", "x.com", "twitter.com", "facebook.com", "quora.com", "tiktok.com", "technopat.net", "kadinlarkulubu.com", "kizlarsoruyor.com"]],
  ["marketplace", ["trendyol.com", "hepsiburada.com", "n11.com", "amazon.com.tr", "ciceksepeti.com", "pazarama.com", "akakce.com", "cimri.com"]],
  ["review", ["google.com", "maps.google.com", "apps.apple.com", "tripadvisor.com", "tripadvisor.com.tr", "yelp.com", "g2.com", "capterra.com", "doktortakvimi.com", "armut.com"]],
];

export function reviewKind(domain: string, ownDomain: string): ReviewKind {
  const d = domain.replace(/^www\./, "").toLowerCase();
  const own = ownDomain.replace(/^www\./, "").toLowerCase();
  if (d === own || d.endsWith(`.${own}`)) return "own";
  for (const [kind, hosts] of KIND_HOSTS) if (hosts.some((h) => d === h || d.endsWith(`.${h}`))) return kind;
  return "other";
}

export interface ReputationReport {
  answers: number;
  /** Markanın anıldığı cevaplardaki ortalama duygu (0-100, 50 nötr); anılmadıysa null. */
  sentiment: number | null;
  byEngine: { engine: EngineId; answers: number; sentiment: number | null }[];
  questions: { text: string; answers: { engine: EngineId; sentiment: number | null; excerpt: string | null }[] }[];
  /** AI'ın markayı anlatırken kullandığı olumsuz ifadeler. */
  negatives: { term: string; example: string }[];
  /** Cevaplarda kaynak gösterilen siteler, türüyle (yorum/şikâyet siteleri önce). */
  sources: { domain: string; kind: ReviewKind; count: number }[];
}

const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);

export function reputationReport(runs: GeoRunResult[], brand: Brand): ReputationReport {
  const sentiments = runs.map((r) => brandSentiment(r.responseText, brand));
  const engines = [...new Set(runs.map((r) => r.engine))];
  const counts = new Map<string, number>();
  for (const r of runs) for (const d of new Set(r.citations.map((c) => c.domain.replace(/^www\./, "").toLowerCase()))) counts.set(d, (counts.get(d) ?? 0) + 1);
  const order: ReviewKind[] = ["complaint", "community", "review", "marketplace", "own", "other"];
  const names = [brand.name, ...(brand.aliases ?? [])];
  return {
    answers: runs.length,
    sentiment: avg(sentiments.filter((s): s is number => s != null)),
    byEngine: engines.map((engine) => ({
      engine,
      answers: runs.filter((r) => r.engine === engine).length,
      sentiment: avg(runs.map((r, i) => (r.engine === engine ? sentiments[i] : null)).filter((s): s is number => s != null)),
    })),
    questions: [...new Set(runs.map((r) => r.promptText))].map((text) => ({
      text,
      answers: runs
        .map((r, i) => ({ r, i }))
        .filter(({ r }) => r.promptText === text)
        .map(({ r, i }) => ({ engine: r.engine, sentiment: sentiments[i], excerpt: brandMentioned(r.responseText, brand) ? sentenceWith(r.responseText, names) : null })),
    })),
    // Site adı ("şikayetvar") olumsuz ifade değildir; kaynak listesinde zaten görünür.
    negatives: (buildPerception(runs, [brand])[0]?.terms ?? []).filter((t) => t.negative && !/[şs]ik[aâ]yet\s*var|sikayetvar/i.test(t.term)).slice(0, 8).map((t) => ({ term: t.term, example: t.example })),
    sources: [...counts]
      .map(([domain, count]) => ({ domain, kind: reviewKind(domain, brand.domain), count }))
      .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || b.count - a.count)
      .slice(0, 15),
  };
}

export interface ReputationChange {
  since: string;
  /** Ton farkı (yeni − eski); iki taramada da ölçülebildiyse. */
  sentimentDelta: number | null;
  from: number | null;
  to: number | null;
  /** Bu taramada ilk kez kaynak gösterilen şikâyet/forum/yorum siteleri. */
  newReviewSources: string[];
}

const REVIEWISH: ReviewKind[] = ["complaint", "community", "review"];

/** İki itibar taraması arasındaki fark (haftalık takip uyarısı için). */
export function reputationChange(prev: ReputationReport, cur: ReputationReport, since: string): ReputationChange {
  const old = new Set(prev.sources.map((s) => s.domain));
  return {
    since,
    sentimentDelta: prev.sentiment != null && cur.sentiment != null ? cur.sentiment - prev.sentiment : null,
    from: prev.sentiment,
    to: cur.sentiment,
    newReviewSources: cur.sources.filter((s) => REVIEWISH.includes(s.kind) && !old.has(s.domain)).map((s) => s.domain),
  };
}
