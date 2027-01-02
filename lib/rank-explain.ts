/**
 * Sıralama değişiminin nedeni: iki kontroldeki Google ilk 10'u karşılaştırır (kodla, AI yok).
 * Veri her kontrolde SerpApi'nin zaten döndürdüğü sonuçlardan kaydedilir; ek arama harcanmaz.
 */

export interface SerpSnap {
  /** İlk 10 organik sonuç: sıra, alan adı, adres, başlık. */
  top: { p: number; d: string; u: string; t: string }[];
  /** Google bu aramada AI Overview gösterdi mi; null/yok = bilinmiyor (cloro'da AI Özeti ayrıca ücretli, sıra takibinde istenmez). */
  ai?: boolean | null;
  /** "İnsanlar şunu da soruyor" soruları. */
  paa: string[];
}

export interface RankExplanation {
  lines: string[];
  /** Şu an senin üstündeki sonuçlar; was = önceki kontroldeki sırası (yoksa null = yeni girdi). */
  above: { p: number; d: string; u: string; t: string; was: number | null }[];
}

const clean = (d: string) => d.toLowerCase().replace(/^www\./, "");
const isOwn = (d: string, own: string) => clean(d) === clean(own) || clean(d).endsWith(`.${clean(own)}`);

export function explainMove(own: string, prevPos: number | null, curPos: number | null, prev: SerpSnap | null, cur: SerpSnap): RankExplanation {
  const cutoff = curPos && curPos <= 10 ? curPos : 11;
  const prevOf = (d: string) => prev?.top.find((x) => clean(x.d) === clean(d))?.p ?? null;
  const above = cur.top.filter((x) => x.p < cutoff && !isOwn(x.d, own)).map((x) => ({ ...x, was: prev ? prevOf(x.d) : null }));
  const lines: string[] = [];
  if (!prev) {
    lines.push("Karşılaştırma için bir sonraki kontrol bekleniyor; aşağıda Google'ın bugünkü ilk 10'u var.");
  } else {
    // Google tek aramada ilk 10'u veriyor: null = ilk 10'da yok.
    const a = prevPos ?? 11;
    const b = curPos ?? 11;
    const fmt = (x: number | null) => (x ? `${x}.` : "10+");
    if (b > a) lines.push(`${curPos == null ? "İlk 10'un dışına düştün" : `${b - a} sıra düştün`} (${fmt(prevPos)} → ${fmt(curPos)}).`);
    else if (b < a) lines.push(`${a - b} sıra yükseldin (${fmt(prevPos)} → ${fmt(curPos)}).`);
    else lines.push(`Sıran değişmedi (${fmt(curPos)}).`);
    if (prevPos && prevPos <= 10 && (!curPos || curPos > 10)) lines.push("İlk sayfadan (ilk 10) çıktın: tıklamaların büyük kısmı burada.");
    const newcomers = above.filter((x) => x.was == null);
    const passed = above.filter((x) => x.was != null && prevPos != null && x.was > prevPos);
    if (newcomers.length) lines.push(`Üstüne yeni giren: ${newcomers.map((x) => `${x.d} (${x.p}.)`).join(", ")}.`);
    if (passed.length) lines.push(`Seni geçen: ${passed.map((x) => `${x.d} (${x.was}. → ${x.p}.)`).join(", ")}.`);
    if (cur.ai === true && prev.ai === false) lines.push("Google bu aramada artık AI Overview gösteriyor: sıran aynı kalsa da tıklama azalabilir.");
    if (cur.ai === false && prev.ai === true) lines.push("Google bu aramada AI Overview göstermeyi bıraktı.");
  }
  return { lines, above };
}

/** Uyarı verilecek düşüş: ilk 10'dan çıktı ya da ilk 20'deyken en az 3 sıra geriledi. Saf. */
export function isRankDrop(prev: number | null, cur: number | null): boolean {
  if (prev == null) return false;
  if (prev <= 10 && (cur == null || cur > 10)) return true;
  return prev <= 20 && cur != null && cur - prev >= 3;
}
