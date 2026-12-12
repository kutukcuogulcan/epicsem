// Paylaşım linki geçerliliği (girişsiz erişim). Çalıştır: node --experimental-strip-types scripts/check-share-link.mjs
import assert from "node:assert/strict";
import { isShareLinkValid, hashSharePassword, verifySharePassword, shareCookieOk, shareCookieValue } from "../lib/share-link.ts";

const now = new Date("2026-11-29T12:00:00Z");
assert.equal(isShareLinkValid({ revokedAt: null, expiresAt: "2026-12-06T12:00:00Z" }, now), true);
assert.equal(isShareLinkValid({ revokedAt: null, expiresAt: "2026-11-29T11:59:59Z" }, now), false, "süresi dolmuş");
assert.equal(isShareLinkValid({ revokedAt: null, expiresAt: "2026-11-29T12:00:00Z" }, now), false, "tam bitiş anında kapalı");
assert.equal(isShareLinkValid({ revokedAt: "2026-11-29T10:00:00Z", expiresAt: "2026-12-06T12:00:00Z" }, now), false, "iptal edilmiş");
assert.equal(isShareLinkValid({ revokedAt: null, expiresAt: "bozuk" }, now), false, "tarih okunamazsa kapalı");
const h = hashSharePassword("gizli-123");
assert.ok(!h.includes("gizli"), "düz şifre saklanmaz");
assert.equal(verifySharePassword("gizli-123", h), true);
assert.equal(verifySharePassword("gizli-124", h), false);
assert.equal(verifySharePassword("x", "bozuk"), false);
assert.notEqual(hashSharePassword("gizli-123"), h, "her seferinde yeni tuz");
assert.equal(shareCookieOk("tok", null, undefined), true, "şifresiz link açık");
assert.equal(shareCookieOk("tok", h, undefined), false);
assert.equal(shareCookieOk("tok", h, shareCookieValue("tok", h)), true);
assert.equal(shareCookieOk("tok2", h, shareCookieValue("tok", h)), false, "başka linkin çerezi geçmez");
assert.equal(shareCookieOk("tok", hashSharePassword("gizli-123"), shareCookieValue("tok", h)), false, "şifre yenilenince eski çerez geçmez");
console.log("check-share-link: ok");
