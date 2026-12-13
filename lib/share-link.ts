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


/** Link önizlemesi/tarayıcı botu mu (Slack, WhatsApp, e-posta güvenlik taraması…): açılış sayılmaz. */
export const isPreviewBot = (ua: string | null) => !ua || /bot|crawl|spider|preview|slack|whatsapp|facebookexternalhit|telegram|discord|skype|headless|curl|wget|python|go-http/i.test(ua);
