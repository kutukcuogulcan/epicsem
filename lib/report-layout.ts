/** Blok blok rapor: son test raporunun bölümleri sıralanabilir/çıkarılabilir bloklar, artı serbest metin notları. */

export const REPORT_BLOCKS = {
  skor: "Göstergeler (görünürlük, pay, sıra, duygu)",
  trend: "Görünürlük trendi",
  ozet: "Özet: ne yapmalı?",
  markalar: "Markalar ve rakip sıralaması",
  lider: "Önündeki rakip",
  konular: "Konulara göre",
  kayip: "Kaybettiğin sorular",
  kazanilan: "Kazandığın sorular",
  algi: "AI seni nasıl anlatıyor?",
  kaynak: "Seni anmayan kaynaklar",
  kaynakturu: "Kaynak türleri",
  aio: "Google AI Overviews",
  site: "Sayfa, site ve dış kaynak işleri",
  isler: "Veriden çıkan işler",
  degisim: "Kazanımlar ve kayıplar (önceki teste göre)",
  analist: "AI analisti (yalnızca sende görünür)",
} as const;
export type BlockId = keyof typeof REPORT_BLOCKS;
export type LayoutItem = { id: BlockId } | { id: "not"; key: string; title: string; text: string };
export type ReportLayout = LayoutItem[];

const FULL: BlockId[] = ["skor", "trend", "ozet", "aio", "site", "analist", "degisim", "isler", "markalar", "konular", "lider", "kayip", "kaynak", "kaynakturu", "algi", "kazanilan"];

export const TEMPLATES: Record<string, { label: string; layout: ReportLayout }> = {
  tam: { label: "Tam rapor", layout: FULL.map((id) => ({ id })) },
  yonetici: {
    label: "Yönetici özeti",
    // Searchable'ın Executive sırası: görünürlük + rakip sıralaması → konular/kayıplar → algı → kaynaklar → ilk yapılacaklar.
    layout: [
      { id: "skor" },
      { id: "trend" },
      { id: "markalar" },
      { id: "lider" },
      { id: "konular" },
      { id: "kayip" },
      { id: "algi" },
      { id: "kaynak" },
      { id: "kaynakturu" },
      { id: "not", key: "ilk", title: "İlk yapacağımız işler", text: "" },
    ],
  },
};

/** Kayıttan/istekten gelen düzeni temizler: bilinmeyen ve tekrarlanan blok atılır, not metni sınırlanır. Boş/bozuksa tam rapor. */
export function sanitizeLayout(v: unknown): ReportLayout {
  if (!Array.isArray(v)) return TEMPLATES.tam.layout;
  const seen = new Set<string>();
  const out: ReportLayout = [];
  for (const x of v.slice(0, 40)) {
    if (!x || typeof x !== "object") continue;
    const id = (x as { id?: unknown }).id;
    if (id === "not") {
      const n = x as { key?: unknown; title?: unknown; text?: unknown };
      const key = typeof n.key === "string" && /^[a-z0-9-]{1,24}$/.test(n.key) ? n.key : "";
      if (!key || seen.has(`not:${key}`)) continue;
      seen.add(`not:${key}`);
      out.push({ id: "not", key, title: String(n.title ?? "").slice(0, 120), text: String(n.text ?? "").slice(0, 4000) });
    } else if (typeof id === "string" && Object.hasOwn(REPORT_BLOCKS, id) && !seen.has(id)) {
      seen.add(id);
      out.push({ id: id as BlockId });
    }
  }
  return out.length ? out : TEMPLATES.tam.layout;
}

export const itemKey = (x: LayoutItem) => (x.id === "not" ? `not:${x.key}` : x.id);

/** i. öğeyi bir yukarı (-1) ya da aşağı (+1) taşır; sınırda değişmez. */
export function move(layout: ReportLayout, i: number, dir: -1 | 1): ReportLayout {
  const j = i + dir;
  if (j < 0 || j >= layout.length) return layout;
  const out = layout.slice();
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

/** Düzende olmayan bloklar ("Blok ekle" listesi). */
export const missingBlocks = (layout: ReportLayout) => (Object.keys(REPORT_BLOCKS) as BlockId[]).filter((id) => !layout.some((x) => x.id === id));

export const LAYOUT_KEY = "report-layout";
