// İstemci de kullanır: node:crypto içermemeli (lib/share-link.ts sunucu tarafı).

/** Beyaz etiket logosu: yalnızca PNG/JPEG/WebP data URL, ~110 KB'a kadar (SVG yok: içinde betik taşıyabilir). */
export const LOGO_MAX_CHARS = 150_000;
export const isValidShareLogo = (v: string) => v.length <= LOGO_MAX_CHARS && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v);

/** Marka rengi "#rrggbb" ve beyaz zeminde okunur olmalı (WCAG ≥4.5:1): butonlarda beyaz yazı, metinde renk olarak kullanılır. */
export function shareColorOk(hex: string): boolean {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return false;
  const lin = (c: string) => {
    const v = parseInt(c, 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const L = 0.2126 * lin(m[1]) + 0.7152 * lin(m[2]) + 0.0722 * lin(m[3]);
  return 1.05 / (L + 0.05) >= 4.5;
}
/** "#4f00ff" → "79 0 255" (CSS --accent değişkeni biçimi). */
export const hexToRgbVar = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(" ");
