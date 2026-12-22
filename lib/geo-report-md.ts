import type { GeoReport } from "./geo-report.ts";
import { pctIn } from "./tr-number.ts";
import type { GeoSummary } from "./geo-summary.ts";
import { sovMarkdown, topSourcesMarkdown, type ReportExtras } from "./report-extras.ts";
import { ENGINE_META } from "./engine-meta.ts";

const DEFAULT_ORDER = ["skor", "ozet", "aio", "site", "markalar", "konular", "motorlar", "kayip", "kaynak", "kazanilan"];
export const SOURCE_LABEL: Record<string, string> = { You: "Siz", Competitor: "Rakip", Corporate: "Kurumsal", Retail: "E-ticaret", Editorial: "Editoryal", Government: "Kamu/Kurum", Reference: "Referans", UGC: "Kullanıcı içeriği", Other: "Diğer" };

/**
 * Raporun Markdown hali (Notion, Slack, AI asistanına yapıştırmak için): rapor sayfasında görünenle aynı veriler.
 */
export function reportMarkdown(d: {
  brand: string;
  createdAt: string;
  report: GeoReport;
  summary?: GeoSummary | null;
  siteItems?: { title: string; why: string; impact: string }[];
  /** Rapor düzeni (blok sırası, notlar); yoksa sayfadaki varsayılan sıra. */
  layout?: ({ id: string } | { id: "not"; key: string; title: string; text: string })[];
  extras?: ReportExtras | null;
  aio?: { summary: { keywords: number; aioShare: number; citedShare: number; topSources: { domain: string; count: number }[] }; rows: { keyword: string; hasAio: boolean; ownRef: number | null; ownRank: number | null; rivalRefs: string[] }[] } | null;
}): string {
  const r = d.report;
  const pct = (x: number) => `%${Math.round(x * 100)}`;
  const date = new Date(d.createdAt).toLocaleDateString("tr-TR");
  const L: string[] = [`# ${d.brand}: AI görünürlük raporu`, ``, `${date} tarihli test · ${r.questions} soru · ${r.answers} AI cevabı (${r.engines.join(", ")})`, ``];
  const k = d.extras?.kpi, pk = d.extras?.prevKpi;
  const dlt = (now: number, before: number | null | undefined, scale = 100) => (before == null ? "" : ` (önceki teste göre ${now - before >= 0 ? "+" : ""}${Math.round((now - before) * scale * 10) / 10})`);
  // Bloklar rapor düzenindeki adlarıyla; her biri Markdown satırları üretir (veri yoksa boş).
  const S: Record<string, () => string[]> = {
    skor: () => [
      `- **Görünürlük:** ${pct(r.visibility)}${r.confidence ? ` (±${r.confidence.margin} puan)` : ""}`,
      ...(k ? [`- **Pay (SoV):** ${pct(k.shareOfVoice)}${dlt(k.shareOfVoice, pk?.shareOfVoice)}`] : []),
      ...(k?.avgPosition != null ? [`- **Ortalama sıra:** ${k.avgPosition.toLocaleString("tr-TR", { maximumFractionDigits: 1 })}${dlt(k.avgPosition, pk?.avgPosition, 1)}`] : []),
      ...(k?.avgSentiment != null ? [`- **Duygu:** ${k.avgSentiment}/100${dlt(k.avgSentiment, pk?.avgSentiment, 1)}`] : []),
      `- **İlk sırada:** ${pct(r.winRate)}`,
      `- **Kaybedilen soru:** ${r.lost.length}/${r.questions}`,
      ...(r.sourcedAnswers ? [`- **Kendi siten kaynak:** ${r.ownCitedIn}/${r.sourcedAnswers} kaynaklı cevapta`] : []),
    ],
    trend: () => ((d.extras?.trend.length ?? 0) > 1 ? [``, `## Görünürlük trendi`, ``, `| Test | Görünürlük | Pay |`, `|---|---|---|`, ...d.extras!.trend.map((t) => `| ${new Date(t.at).toLocaleDateString("tr-TR")} | ${pct(t.visibility)} | ${pct(t.shareOfVoice)} |`)] : []),
    ozet: () => {
      const s = d.summary;
      if (!s) return [];
      const o = [``, `## Özet`, ``, s.headline];
      if (s.cause) o.push(``, s.cause);
      if (s.actions.length) o.push(``, `### Öncelikli işler`, ``, ...s.actions.map((a, i) => `${i + 1}. ${a.action} _(etki: ${a.impact}, efor: ${a.effort})_ — ${a.why}`));
      if (s.articles?.length) o.push(``, `### Yazılacak yazılar`, ``, ...s.articles.map((a) => `- **${a.title}** — cevapladığı sorular: ${a.questions.join(" · ")}`));
      return o;
    },
    aio: () => {
      const a = d.aio;
      if (!a) return [];
      return [``, `## Google AI özeti`, ``, `${a.summary.keywords} kelimenin ${pctIn(a.summary.aioShare * 100)} AI özeti çıkıyor; bunların ${pctIn(a.summary.citedShare * 100)} siten kaynak.`, ``, `| Kelime | AI özeti | Kaynak sıran | Rakip kaynaklar | Google sıran |`, `|---|---|---|---|---|`, ...a.rows.map((x) => `| ${x.keyword} | ${x.hasAio ? "var" : "yok"} | ${x.ownRef ?? (x.hasAio ? "değilsin" : "—")} | ${x.rivalRefs.join(", ") || "—"} | ${x.ownRank ?? "20+"} |`)];
    },
    site: () => (d.siteItems?.length ? [``, `## Sayfa, site ve dış kaynak işleri`, ``, ...d.siteItems.map((x) => `- ${x.title} _(etki: ${x.impact})_ — ${x.why}`)] : []),
    markalar: () => (r.brands.length ? [``, `## Markalar`, ``, `| Marka | Görünürlük | İlk sırada (cevap) |`, `|---|---|---|`, ...r.brands.map((b) => `| ${b.name}${b.own ? " (sen)" : ""} | ${pct(b.visibility)} | ${b.firsts} |`)] : []),
    konular: () => (r.topics.length > 1 ? [``, `## Konulara göre`, ``, `| Konu | Görünürlük | İlk sıra | Lider rakip |`, `|---|---|---|---|`, ...r.topics.map((t) => `| ${t.topic} | ${pct(t.visibility)} | ${pct(t.winRate)} | ${t.leader ? t.leader.name : "—"} |`)] : []),
    motorlar: () => engineMarkdown(r.byEngine),
    kayip: () => (r.lost.length ? [``, `## Kaybettiğin sorular`, ``, ...r.lost.map((q) => `- ${q.question} — ${q.lost}/${q.total} motorda anılmadın`)] : []),
    kaynak: () => (r.gapSources.length ? [``, `## AI'ın baktığı ama seni anmayan kaynaklar`, ``, ...r.gapSources.map((g) => `- ${g.domain} (${g.count} cevap)`)] : []),
    pay: () => sovMarkdown(d.extras?.sov),
    siteler: () => topSourcesMarkdown(d.extras?.topSources, SOURCE_LABEL),
    kaynakturu: () => (d.extras?.sourceMix.length ? [``, `## Kaynak türleri`, ``, ...d.extras.sourceMix.map((m) => `- ${SOURCE_LABEL[m.type] ?? m.type}: ${pct(m.share)} (${m.count} atıf)`)] : []),
    alinti: () => quotesMarkdown(r.quotes),
    kazanilan: () => (r.wonQuestions.length ? [``, `## Kazandığın sorular`, ``, ...r.wonQuestions.map((q) => `- ${q}`)] : []),
  };
  const order = d.layout ?? DEFAULT_ORDER.map((id) => ({ id }));
  for (const x of order) {
    if ("text" in x) {
      if (x.text.trim()) L.push(``, `## ${x.title || "Not"}`, ``, x.text.trim());
    } else L.push(...(S[x.id]?.() ?? []));
  }
  return L.join("\n") + "\n";
}

const p100 = (x: number) => `%${Math.round(x * 100)}`;
/** Motor tablosu ve alıntılar (Markdown; rapor ve aylık rapor ortak). */
export function engineMarkdown(byEngine: GeoReport["byEngine"]): string[] {
  return (byEngine?.length ?? 0) > 1 ? [``, `## AI motorlarına göre`, ``, `| Motor | Cevap | Görünürlük | İlk sıra |`, `|---|---|---|---|`, ...byEngine!.map((e) => `| ${ENGINE_META[e.engine]?.name ?? e.engine} | ${e.answers} | ${p100(e.visibility)} | ${p100(e.winRate)} |`)] : [];
}
export function quotesMarkdown(quotes: GeoReport["quotes"]): string[] {
  return quotes?.length ? [``, `## AI ne dedi?`, ``, ...quotes.flatMap((q) => [`**${q.question}** (${ENGINE_META[q.engine]?.name ?? q.engine}, ${q.won ? "ilk sıradasın" : `${q.brand} önde, sen yoksun`})`, ``, `> ${q.text}`, ``])] : [];
}
