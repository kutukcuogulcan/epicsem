import type { GeoReport } from "./geo-report.ts";
import type { MonthlyReport } from "./monthly-report.ts";
import { sovMarkdown, topSourcesMarkdown, type ReportExtras } from "./report-extras.ts";
import { engineMarkdown, quotesMarkdown, SOURCE_LABEL } from "./geo-report-md.ts";
import type { DomainStats } from "./competitor-compare.ts";
import type { MapReportRow } from "./map-grid.ts";

const pct = (x: number) => `%${Math.round(x * 100)}`;
const day = (iso: string) => new Date(iso).toLocaleDateString("tr-TR");
const STATUS: Record<string, string> = { doing: "Yapılıyor", open: "Sırada" };

/** Aylık raporun Markdown hali; blok sırası ve notlar rapor düzeninden (yoksa varsayılan sıra). Sayfada görünenle aynı veriler. */
export function monthlyMarkdown(d: {
  brand: string;
  monthly: MonthlyReport;
  report: GeoReport;
  headline?: string | null;
  extras?: ReportExtras | null;
  layout?: ({ id: string } | { id: "not"; key: string; title: string; text: string })[];
  google?: { keywords: number; domains: DomainStats[]; behind: { keyword: string; me: number | null; rival: string; rivalPosition: number }[]; change?: { keywords: number; from: string; domains: { top10: number; avgPosition: number | null }[] } | null } | null;
  maps?: MapReportRow[];
}): string {
  const m = d.monthly, r = d.report, k = d.extras?.kpi;
  const change = m.start && m.end ? Math.round((m.end.visibility - m.start.visibility) * 100) : null;
  const L = [`# ${d.brand}: aylık AI görünürlük raporu`, ``, `${day(m.from)} – ${day(m.to)} · dönemdeki ${m.tests.length} test`];
  const S: Record<string, () => string[]> = {
    puan: () => [
      ``, `## Puan`, ``,
      `- **Dönem başı:** ${m.start ? `${pct(m.start.visibility)} (${day(m.start.at)})` : "—"}`,
      `- **Şimdi:** ${m.end ? `${pct(m.end.visibility)} (${day(m.end.at)})` : "—"}`,
      `- **Değişim:** ${change == null ? "—" : `${change > 0 ? "+" : ""}${change} puan`}`,
      `- **İlk sırada (son test):** ${pct(r.winRate)}`,
      ...(m.tests.length > 1 ? [``, `| Test | Görünürlük |`, `|---|---|`, ...m.tests.map((t) => `| ${day(t.at)} | ${pct(t.visibility)} |`)] : []),
    ],
    gostergeler: () => (k ? [``, `## Göstergeler (son test)`, ``, `- **Pay (SoV):** ${pct(k.shareOfVoice)}`, ...(k.avgPosition != null ? [`- **Ortalama sıra:** ${k.avgPosition.toLocaleString("tr-TR", { maximumFractionDigits: 1 })}`] : []), ...(k.avgSentiment != null ? [`- **Duygu:** ${k.avgSentiment}/100`] : [])] : []),
    sonuclar: () => [``, `## Sonuçlar`, ...(d.headline ? [``, d.headline] : []), ``, `### Kazanılan sorular (${r.wonQuestions.length})`, ``, ...(r.wonQuestions.length ? r.wonQuestions.map((q) => `- ${q}`) : ["- —"]), ``, `### Kaybedilen sorular (${r.lost.length})`, ``, ...(r.lost.length ? r.lost.map((q) => `- ${q.question}`) : ["- —"])],
    yapilan: () => [``, `## Bu dönemde ne yapıldı`, ``, ...(m.done.length || m.published.length ? [...m.done.map((x) => `- ${x.title} (${day(x.at)}${x.visibilityThen != null ? `, o gün ${pct(x.visibilityThen)}` : ""})`), ...m.published.map((x) => `- Yazı yayımlandı: ${x.url ? `[${x.title}](${x.url})` : x.title} (${day(x.at)})`)] : ["Bu dönemde “yapıldı” işaretlenen iş ya da yayımlanan yazı yok."])],
    sirada: () => [``, `## Sırada ne var`, ``, ...(m.next.length ? m.next.map((x, i) => `${i + 1}. **${x.title}** — ${[STATUS[x.status], `etki: ${x.impact}`, x.why].filter(Boolean).join(" · ")}`) : ["Açık iş yok."])],
    pay: () => sovMarkdown(d.extras?.sov),
    siteler: () => topSourcesMarkdown(d.extras?.topSources, SOURCE_LABEL),
    motorlar: () => engineMarkdown(d.report?.byEngine),
    alinti: () => quotesMarkdown(d.report?.quotes),
    google: () => {
      const g = d.google;
      if (!g) return [];
      return [
        ``, `## Google sıraları ve rakipler`, ``, `Takip edilen ${g.keywords} kelimede son Google kontrolü. Tıklama payı sıraya göre tahmindir.`, ``,
        `| Site | İlk 3 | İlk 10 | Ort. sıra | Tahmini tıklama payı |${g.change ? " Değişim |" : ""}`, `|---|---|---|---|---|${g.change ? "---|" : ""}`,
        ...g.domains.map((x, i) => {
          const c = g.change?.domains[i];
          const ch = c ? [c.top10 ? `${c.top10 > 0 ? "+" : ""}${c.top10} kelime` : null, c.avgPosition ? `sıra ${c.avgPosition > 0 ? "+" : ""}${c.avgPosition.toLocaleString("tr-TR")}` : null].filter(Boolean).join(", ") || "aynı" : "";
          return `| ${x.name}${x.own ? " (siz)" : ""} | ${x.top3} | ${x.top10}/${g.keywords} | ${x.avgPosition != null ? x.avgPosition.toLocaleString("tr-TR", { maximumFractionDigits: 1 }) : "—"} | ${pct(x.share)} |${g.change ? ` ${ch} |` : ""}`;
        }),
        ...(g.change ? [``, `Değişim: ${day(g.change.from)} tarihinden beri, iki tarihte de ölçülen ${g.change.keywords} kelimede (ortalama sırada eksi daha iyi).`] : []),
        ...(g.behind.length ? [``, `### Rakibin önde olduğu kelimeler`, ``, ...g.behind.map((b) => `- ${b.keyword}: ${b.rival} ${b.rivalPosition}., siz ${b.me ? `${b.me}.` : "ilk 10'da değil"}`)] : []),
      ];
    },
    harita: () =>
      d.maps?.length
        ? [
            ``, `## Google Haritalar sıraları`, ``, `İşletmenin çevresindeki noktalardan yapılan Google Haritalar aramalarında kaçıncı çıktığı (son tarama).`, ``,
            `| Kelime | İşletme | İlk 3 | Görünen | Ort. sıra | Değişim (ilk 3) |`, `|---|---|---|---|---|---|`,
            ...d.maps.map((x) => `| ${x.keyword} | ${x.place} | ${x.top3}/${x.points} | ${x.found}/${x.points} | ${x.avgRank != null ? x.avgRank.toLocaleString("tr-TR") : "—"} | ${x.change == null ? "—" : `${x.change > 0 ? "+" : ""}${x.change} nokta`} |`),
          ]
        : [],
    kaynakturu: () => (d.extras?.sourceMix.length ? [``, `## Kaynak türleri`, ``, ...d.extras.sourceMix.map((x) => `- ${SOURCE_LABEL[x.type] ?? x.type}: ${pct(x.share)} (${x.count} atıf)`)] : []),
  };
  for (const x of d.layout ?? ["puan", "sonuclar", "yapilan", "sirada"].map((id) => ({ id }))) {
    if ("text" in x) {
      if (x.text.trim()) L.push(``, `## ${x.title || "Not"}`, ``, x.text.trim());
    } else L.push(...(S[x.id]?.() ?? []));
  }
  return L.join("\n") + "\n";
}
