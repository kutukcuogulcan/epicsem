// Paylaşım linki geçerliliği (girişsiz erişim). Çalıştır: node --experimental-strip-types scripts/check-share-link.mjs
import assert from "node:assert/strict";
import { isShareLinkValid } from "../lib/share-link.ts";

const now = new Date("2026-11-29T12:00:00Z");
assert.equal(isShareLinkValid({ revokedAt: null, expiresAt: "2026-12-06T12:00:00Z" }, now), true);
assert.equal(isShareLinkValid({ revokedAt: null, expiresAt: "2026-11-29T11:59:59Z" }, now), false, "süresi dolmuş");
assert.equal(isShareLinkValid({ revokedAt: null, expiresAt: "2026-11-29T12:00:00Z" }, now), false, "tam bitiş anında kapalı");
assert.equal(isShareLinkValid({ revokedAt: "2026-11-29T10:00:00Z", expiresAt: "2026-12-06T12:00:00Z" }, now), false, "iptal edilmiş");
assert.equal(isShareLinkValid({ revokedAt: null, expiresAt: "bozuk" }, now), false, "tarih okunamazsa kapalı");
console.log("check-share-link: ok");
