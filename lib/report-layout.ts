/** Blok blok rapor: son test raporunun ve aylık raporun bölümleri sıralanabilir/çıkarılabilir bloklar, artı serbest metin notları. */

export const REPORT_BLOCKS = {
  skor: "Göstergeler (görünürlük, pay, sıra, duygu)",
  trend: "Görünürlük trendi",
  ozet: "Özet: ne yapmalı?",
  markalar: "Markalar ve rakip sıralaması",
  pay: "Rakiplerle pay (son testler)",
  lider: "Önündeki rakip",
  konular: "Konulara göre",
  motorlar: "AI motorlarına göre",
  kayip: "Kaybettiğin sorular",
  kazanilan: "Kazandığın sorular",
  algi: "AI seni nasıl anlatıyor?",
  alinti: "AI ne dedi? (gerçek cevaplardan)",
  kaynak: "Seni anmayan kaynaklar",
  kaynakturu: "Kaynak türleri",
  siteler: "En çok kaynak gösterilen siteler",
  aio: "Google AI Overviews",
  site: "Sayfa, site ve dış kaynak işleri",
  isler: "Veriden çıkan işler",
  degisim: "Kazanımlar ve kayıplar (önceki teste göre)",
  analist: "AI analisti (yalnızca sende görünür)",
} as const;
export const MONTHLY_BLOCKS = {
  puan: "Puan (dönem başı → şimdi)",
  gostergeler: "Göstergeler (pay, sıra, duygu)",
  pay: "Rakiplerle pay (son testler)",
  motorlar: "AI motorlarına göre (son test)",
  alinti: "AI ne dedi? (son test)",
  sonuclar: "Sonuçlar (kazanılan / kaybedilen sorular)",
  yapilan: "Bu dönemde ne yapıldı",
  sirada: "Sırada ne var",
  kaynakturu: "Kaynak türleri",
  siteler: "En çok kaynak gösterilen siteler",
  aitrafik: "AI asistanlarından gelen ziyaret (GA4)",
  google: "Google sıraları ve rakipler",
  harita: "Google Haritalar sıraları",
} as const;
export type ReportBlockId = keyof typeof REPORT_BLOCKS;
export type MonthlyBlockId = keyof typeof MONTHLY_BLOCKS;
export type BlockId = ReportBlockId | MonthlyBlockId;
export type LayoutKind = "rapor" | "aylik";
export type LayoutItem = { id: BlockId } | { id: "not"; key: string; title: string; text: string };
export type ReportLayout = LayoutItem[];

const FULL: ReportBlockId[] = ["skor", "trend", "ozet", "aio", "site", "analist", "degisim", "isler", "markalar", "pay", "konular", "motorlar", "lider", "kayip", "kaynak", "kaynakturu", "siteler", "algi", "alinti", "kazanilan"];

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
      { id: "motorlar" },
      { id: "kayip" },
      { id: "algi" },
      { id: "alinti" },
      { id: "kaynak" },
      { id: "kaynakturu" },
      { id: "siteler" },
      { id: "not", key: "ilk", title: "İlk yapacağımız işler", text: "" },
    ],
  },
};

export const MONTHLY_TEMPLATES: Record<string, { label: string; layout: ReportLayout }> = {
  tam: { label: "Tam aylık rapor", layout: (["puan", "gostergeler", "aitrafik", "google", "harita", "pay", "sonuclar", "motorlar", "alinti", "yapilan", "sirada", "kaynakturu", "siteler"] as const).map((id) => ({ id })) },
  kisa: {
    label: "Kısa özet",
    layout: [{ id: "puan" }, { id: "yapilan" }, { id: "sirada" }, { id: "not", key: "gelecek", title: "Önümüzdeki ay", text: "" }],
  },
};

/** Rapor türüne göre blok adları, şablonlar ve kayıt anahtarı. */
export const KINDS: Record<LayoutKind, { blocks: Record<string, string>; templates: Record<string, { label: string; layout: ReportLayout }>; key: string }> = {
  rapor: { blocks: REPORT_BLOCKS, templates: TEMPLATES, key: "report-layout" },
  aylik: { blocks: MONTHLY_BLOCKS, templates: MONTHLY_TEMPLATES, key: "monthly-layout" },
};

/** Kayıttan/istekten gelen düzeni temizler: bilinmeyen (o türde olmayan) ve tekrarlanan blok atılır, not metni sınırlanır. Boş/bozuksa tam rapor. */
export function sanitizeLayout(v: unknown, kind: LayoutKind = "rapor"): ReportLayout {
  const { blocks, templates } = KINDS[kind];
  if (!Array.isArray(v)) return templates.tam.layout;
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
    } else if (typeof id === "string" && Object.hasOwn(blocks, id) && !seen.has(id)) {
      seen.add(id);
      out.push({ id: id as BlockId });
    }
  }
  return out.length ? out : templates.tam.layout;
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
export const missingBlocks = (layout: ReportLayout, kind: LayoutKind = "rapor") => (Object.keys(KINDS[kind].blocks) as BlockId[]).filter((id) => !layout.some((x) => x.id === id));

export const LAYOUT_KEY = KINDS.rapor.key;

/** Bilinen-blok kaydından önce eklenmiş bloklar: eski kayıtlı düzenlerde yalnız bunlar "yeni" sayılır. */
const LATE_BLOCKS: Record<LayoutKind, string[]> = { rapor: [], aylik: ["google", "harita"] };

/** Kayıtlı düzen kaydedildikten sonra eklenen ve düzende olmayan bloklar ("yeni bölüm var" bildirimi). known: kayıt anındaki blok listesi (yoksa eski kayıt). */
export function newBlocks(layout: ReportLayout, kind: LayoutKind, known: unknown): BlockId[] {
  const k = Array.isArray(known) ? known : LATE_BLOCKS[kind].length ? Object.keys(KINDS[kind].blocks).filter((id) => !LATE_BLOCKS[kind].includes(id)) : null;
  return k ? missingBlocks(layout, kind).filter((id) => !k.includes(id)) : [];
}
