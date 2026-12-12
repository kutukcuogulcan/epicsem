import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/** Paylaşım linki yalnızca iptal edilmemişse ve süresi dolmamışsa açılır (girişsiz erişimin tek kapısı). */
export function isShareLinkValid(link: { revokedAt: string | null; expiresAt: string }, now: Date = new Date()): boolean {
  const exp = new Date(link.expiresAt).getTime();
  return !link.revokedAt && Number.isFinite(exp) && exp > now.getTime();
}


/** Paylaşım şifresi: "salt:hash" (scrypt). Düz şifre saklanmaz. */
export function hashSharePassword(pw: string): string {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(pw, salt, 32).toString("hex")}`;
}
export function verifySharePassword(pw: string, stored: string): boolean {
  const [salt, hex] = stored.split(":");
  if (!salt || !hex) return false;
  const want = Buffer.from(hex, "hex");
  const got = scryptSync(pw, salt, want.length);
  return got.length === want.length && timingSafeEqual(got, want);
}
/** Şifre doğrulandıktan sonra verilen çerez değeri: token + gizli hash'ten türer (tuz bilinmeden üretilemez); şifre değişirse/silinirse geçersizleşir. */
export const shareCookieValue = (token: string, stored: string) => createHash("sha256").update(`${token}:${stored}`).digest("base64url");
export const shareCookieName = (token: string) => `sp_${token.slice(0, 16)}`;
export function shareCookieOk(token: string, stored: string | null, cookie: string | undefined): boolean {
  if (!stored) return true;
  if (!cookie) return false;
  const a = Buffer.from(cookie), b = Buffer.from(shareCookieValue(token, stored));
  return a.length === b.length && timingSafeEqual(a, b);
}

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
