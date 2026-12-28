import type { GeoReport } from "./geo-report.ts";
import type { RunDiff } from "./geo-diff.ts";

/**
 * Maya/Peec tarzı özet: "ne oldu, neden, şimdi ne yapmalı" + etki/efor etiketli öncelikli işler.
 * AI yalnızca buradaki olguları yorumlar (1 sorgu, test başına bir kez); kazanım/kayıplar koddan gelir (RunDiff).
 */

export interface SummaryAction {
  action: string;
  why: string;
  impact: "yüksek" | "orta" | "düşük";
  effort: "düşük" | "orta" | "yüksek";
}
/** Peec "content brief" gibi: kaybedilen sorulara cevap veren, yazılacak yazı önerisi. */
export interface SummaryArticle {
  title: string;
  keyword: string;
  topic: string;
  questions: string[];
}
export interface GeoSummary {
  headline: string;
  cause: string | null;
  urgentAction: string | null;
  actions: SummaryAction[];
  articles?: SummaryArticle[];
}

const pct = (x: number) => `%${Math.round(x * 100)}`;
// AI'a motorların kullanıcının bildiği adı gider ("anthropic" değil "Claude").
const ENG: Record<string, string> = { openai: "ChatGPT", anthropic: "Claude", google: "Gemini", perplexity: "Perplexity", deepseek: "DeepSeek", xai: "Grok", meta: "Meta AI", microsoft: "Copilot", google_aio: "Google AI Overviews" };
const eng = (e: string) => ENG[e] ?? e;

/** AI'a gidecek olgular — hepsi testten sayılmış; AI bunların dışına çıkamaz. */
export function summaryFacts(brand: string, r: GeoReport, diff: RunDiff | null, excerpts: string[] = []): string {
  const lines = [
    `Marka: ${brand}. Son test: ${r.questions} soru, ${r.answers} AI cevabı (${r.engines.map(eng).join(", ")}).`,
    `Görünürlük ${pct(r.visibility)}${r.confidence ? ` (±${r.confidence.margin} puan)` : ""}, ilk sırada ${pct(r.winRate)}. Kendi sitesi ${r.sourcedAnswers ? `${r.ownCitedIn}/${r.sourcedAnswers} kaynaklı cevapta kaynak` : "hiçbir cevap kaynak göstermedi"}.`,
    `Markalar (görünürlük, ilk sıra sayısı): ${r.brands.map((b) => `${b.name}${b.own ? " (kendisi)" : ""} ${pct(b.visibility)}/${b.firsts}`).join("; ")}.`,
    r.leader ? `Lider rakip ${r.leader.name}: ${r.leader.aheadIn} cevapta markadan önce, ${r.leader.citedIn} cevapta kendi sitesi kaynak. En çok kaynak gösterilen sayfası: ${r.leader.pages[0]?.url ?? "yok"}.` : "",
    r.topics.length > 1 ? `Konular (en zayıftan): ${r.topics.slice(0, 5).map((t) => `${t.topic} ${pct(t.visibility)} görünür/${pct(t.winRate)} ilk${t.leader ? `, lider ${t.leader.name}` : ""}`).join("; ")}.` : "",
    r.lost.length ? `Kaybedilen sorular: ${r.lost.slice(0, 5).map((q) => `"${q.question.slice(0, 140)}" (${q.lost}/${q.total} motorda anılmadı${q.engines.find((e) => e.winner) ? `, öne çıkan ${q.engines.find((e) => e.winner)!.winner}` : ""})`).join("; ")}.` : "Kaybedilen soru yok.",
    r.gapSources.length ? `Kaybedilen cevaplarda AI'ın baktığı dış kaynaklar: ${r.gapSources.slice(0, 6).map((g) => `${g.domain} (${g.count})`).join(", ")}.` : "",
    r.perception.negatives.length ? `Marka cümlelerinde olumsuz ifadeler: ${r.perception.negatives.map((t) => t.term).join(", ")}.` : "",
    diff && diff.compared
      ? `Önceki teste göre (${diff.compared} ortak cevap): görünürlük ${pct(diff.visibilityBefore)} → ${pct(diff.visibilityAfter)}; kazanılan ${diff.gained.length}, kaybedilen ${diff.lost.length}${diff.rivals.length ? `; rakip değişimi: ${diff.rivals.slice(0, 4).map((x) => `${x.name} ${x.before}→${x.after}`).join(", ")}` : ""}${diff.newSources.length ? `; yeni kaynaklar: ${diff.newSources.slice(0, 5).join(", ")}` : ""}${diff.byEngine?.length ? `; motor bazında: ${diff.byEngine.slice(0, 4).map((x) => `${eng(x.key)} ${pct(x.before)}→${pct(x.after)} (${x.n} cevap)`).join(", ")}` : ""}${diff.byTopic?.length ? `; konu bazında: ${diff.byTopic.slice(0, 4).map((x) => `${x.key} ${pct(x.before)}→${pct(x.after)} (${x.n} cevap)`).join(", ")}` : ""}.`
      : "Karşılaştırılacak önceki test yok.",
    excerpts.length ? `Kaybedilen cevaplardan alıntılar:\n${excerpts.map((e) => `- ${e}`).join("\n")}` : "",
  ];
  return lines.filter(Boolean).join("\n");
}

export function summaryPrompt(facts: string): string {
  return `Sen bir GEO (AI görünürlüğü) analistisin. Aşağıdaki olgular bir markanın ChatGPT/Claude/Gemini cevaplarındaki son test sonucudur. Maya ve Peec panellerindeki gibi kısa, Türkçe bir özet yaz.

OLGULAR:
${facts}

Yalnızca JSON döndür:
{"headline":"tek cümle: en önemli durum (sayıyla)","cause":"tek cümle: olgulardan görünen en olası neden ya da null","urgentAction":"tek cümle, fiille başlayan en acil iş ya da null","actions":[{"action":"fiille başlayan somut iş (hangi soru/sayfa/kaynak)","why":"tek satır gerekçe, olgulardaki sayıyla","impact":"yüksek|orta|düşük","effort":"düşük|orta|yüksek"}],"articles":[{"title":"yazı başlığı","keyword":"ana arama ifadesi","topic":"konu adı","questions":["bu yazının cevaplayacağı kaybedilen soru"]}]}
"articles": en zayıf konular ve kaybedilen sorular için 2-3 yazı önerisi (kaybedilen soru yoksa boş liste). Başlık soruyu doğrudan cevaplayan, 50-70 karakter, marka adı ve yıl yok; topic olgulardaki konu adı; questions olgulardaki kaybedilen sorulardan birebir kopya (1-3 tane). Her yazı farklı sorulara cevap versin (iki yazı aynı soruyu hedeflemesin). Yazı önerdiğin işi "actions" içinde tekrar yazma; actions sayfa güncelleme, dış kaynak ve diğer işler için.
Kurallar: 3-5 iş, etki×aciliyete göre sırala. Her iş uygulanabilir bir değişiklik olsun: ya sitede yeni bir sayfa/yazı ("…" başlığıyla, kaybedilen soruyu cevaplayan) ya da var olan bir sayfayı güncellemek (hangi bilgiyi ekleyeceği), ya da olgulardaki bir dış kaynakta yer almak (hangi site, ne için). "Kontrol edin", "izleyin", "ölçün", "not edin", "inceleyin", "değerlendirin" gibi yalnızca bakmayı söyleyen iş yazma. Yalnızca olgulardaki sayıları, markaları, siteleri ve soruları kullan; yeni bilgi, ürün özelliği ya da rakam uydurma. Neden belirsizse "muhtemelen" de. Tek cevaplık değişimi eğilim diye sunma.`;
}

const pick = <T extends string>(v: unknown, ok: readonly T[], d: T): T => (ok.includes(v as T) ? (v as T) : d);
// Sınırı aşan metin kelime ortasında kesilmesin: son boşlukta kes, "…" ekle.
const cut = (t: string, n: number) => (t.length <= n ? t : `${t.slice(0, n).replace(/\s+\S*$/, "").replace(/[,;:]$/, "")}…`);
const s = (v: unknown, n: number) => (typeof v === "string" && v.trim() && v.trim().toLowerCase() !== "null" ? cut(v.trim(), n) : null);

// Türkçede yüklem sonda: "…var mı kontrol edin." yalnızca bakmayı söyler, değişiklik değil → iş listesine girmez.
const VAGUE = /(kontrol ed|izley|izlen|ölçün|not ed|inceley|değerlendir|takip ed|gözden geçir|gözlemle)\p{L}*[.!]?\s*$/iu;

/** AI cevabını doğrular: eksik/boş alanlar atılır, etiketler sabit değerlere sıkıştırılır. */
export function parseSummary(raw: Record<string, unknown>): GeoSummary | null {
  const headline = s(raw.headline, 240);
  if (!headline) return null;
  const actions = (Array.isArray(raw.actions) ? raw.actions : [])
    .map((a: any) => ({ action: s(a?.action, 220), why: s(a?.why, 260), impact: pick(a?.impact, ["yüksek", "orta", "düşük"] as const, "orta"), effort: pick(a?.effort, ["düşük", "orta", "yüksek"] as const, "orta") }))
    .filter((a): a is SummaryAction => !!a.action && !!a.why && !VAGUE.test(a.action))
    .slice(0, 5);
  const articles = (Array.isArray(raw.articles) ? raw.articles : [])
    .map((a: any) => ({ title: s(a?.title, 90), keyword: s(a?.keyword, 80), topic: s(a?.topic, 60) ?? "", questions: (Array.isArray(a?.questions) ? a.questions : []).map((q: unknown) => s(q, 220)).filter(Boolean).slice(0, 3) }))
    .filter((a: any): a is SummaryArticle => !!a.title && !!a.keyword && a.questions.length > 0)
    // Aynı soruyu hedefleyen ikinci yazı atılır.
    .filter((a: SummaryArticle, i: number, xs: SummaryArticle[]) => !xs.slice(0, i).some((b) => b.questions.some((q) => a.questions.includes(q))))
    .slice(0, 3);
  return { headline, cause: s(raw.cause, 360), urgentAction: s(raw.urgentAction, 220), actions, articles };
}
