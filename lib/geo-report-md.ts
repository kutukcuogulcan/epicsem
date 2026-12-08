import type { GeoReport } from "./geo-report.ts";
import type { GeoSummary } from "./geo-summary.ts";

/**
 * Raporun Markdown hali (Notion, Slack, AI asistanına yapıştırmak için): rapor sayfasında görünenle aynı veriler.
 */
export function reportMarkdown(d: {
  brand: string;
  createdAt: string;
  report: GeoReport;
  summary?: GeoSummary | null;
  siteItems?: { title: string; why: string; impact: string }[];
  aio?: { summary: { keywords: number; aioShare: number; citedShare: number; topSources: { domain: string; count: number }[] }; rows: { keyword: string; hasAio: boolean; ownRef: number | null; ownRank: number | null; rivalRefs: string[] }[] } | null;
}): string {
  const r = d.report;
  const pct = (x: number) => `%${Math.round(x * 100)}`;
  const date = new Date(d.createdAt).toLocaleDateString("tr-TR");
  const L: string[] = [`# ${d.brand}: AI görünürlük raporu`, ``, `${date} tarihli test · ${r.questions} soru · ${r.answers} AI cevabı (${r.engines.join(", ")})`, ``];
  L.push(`- **Görünürlük:** ${pct(r.visibility)}${r.confidence ? ` (±${r.confidence.margin} puan)` : ""}`);
  L.push(`- **İlk sırada:** ${pct(r.winRate)}`);
  L.push(`- **Kaybedilen soru:** ${r.lost.length}/${r.questions}`);
  if (r.sourcedAnswers) L.push(`- **Kendi siten kaynak:** ${r.ownCitedIn}/${r.sourcedAnswers} kaynaklı cevapta`);
  const s = d.summary;
  if (s) {
    L.push(``, `## Özet`, ``, s.headline);
    if (s.cause) L.push(``, s.cause);
    if (s.actions.length) L.push(``, `### Öncelikli işler`, ``, ...s.actions.map((a, i) => `${i + 1}. ${a.action} _(etki: ${a.impact}, efor: ${a.effort})_ — ${a.why}`));
    if (s.articles?.length) L.push(``, `### Yazılacak yazılar`, ``, ...s.articles.map((a) => `- **${a.title}** — cevapladığı sorular: ${a.questions.join(" · ")}`));
  }
  if (d.aio) {
    const a = d.aio;
    L.push(``, `## Google AI özeti`, ``, `${a.summary.keywords} kelimenin ${pct(a.summary.aioShare)}'inde AI özeti çıkıyor; bunların ${pct(a.summary.citedShare)}'inde siten kaynak.`, ``, `| Kelime | AI özeti | Kaynak sıran | Rakip kaynaklar | Google sıran |`, `|---|---|---|---|---|`);
    for (const x of a.rows) L.push(`| ${x.keyword} | ${x.hasAio ? "var" : "yok"} | ${x.ownRef ?? (x.hasAio ? "değilsin" : "—")} | ${x.rivalRefs.join(", ") || "—"} | ${x.ownRank ?? "20+"} |`);
  }
  if (d.siteItems?.length) L.push(``, `## Sayfa, site ve dış kaynak işleri`, ``, ...d.siteItems.map((x) => `- ${x.title} _(etki: ${x.impact})_ — ${x.why}`));
  if (r.brands.length) {
    L.push(``, `## Markalar`, ``, `| Marka | Görünürlük | İlk sırada (cevap) |`, `|---|---|---|`);
    for (const b of r.brands) L.push(`| ${b.name}${b.own ? " (sen)" : ""} | ${pct(b.visibility)} | ${b.firsts} |`);
  }
  if (r.topics.length > 1) {
    L.push(``, `## Konulara göre`, ``, `| Konu | Görünürlük | İlk sıra | Lider rakip |`, `|---|---|---|---|`);
    for (const t of r.topics) L.push(`| ${t.topic} | ${pct(t.visibility)} | ${pct(t.winRate)} | ${t.leader ? t.leader.name : "—"} |`);
  }
  if (r.lost.length) L.push(``, `## Kaybettiğin sorular`, ``, ...r.lost.map((q) => `- ${q.question} — ${q.lost}/${q.total} motorda anılmadın`));
  if (r.gapSources.length) L.push(``, `## AI'ın baktığı ama seni anmayan kaynaklar`, ``, ...r.gapSources.map((g) => `- ${g.domain} (${g.count} cevap)`));
  if (r.wonQuestions.length) L.push(``, `## Kazandığın sorular`, ``, ...r.wonQuestions.map((q) => `- ${q}`));
  return L.join("\n") + "\n";
}
