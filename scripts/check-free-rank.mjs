// Ücretsiz sıra bulucu. Çalıştır: node --experimental-strip-types scripts/check-free-rank.mjs
import assert from "node:assert/strict";
import { findRank, normDomain, validDomain } from "../lib/free-rank.ts";

assert.equal(normDomain(" https://www.Site.com/yol?x=1 "), "site.com");
assert.ok(validDomain("site.com.tr"));
assert.ok(!validDomain("localhost"));
assert.ok(!validDomain("a b.com"));
const rows = [
  { rank: 1, domain: "rakip.com", url: "https://rakip.com/" },
  { rank: 4, domain: "blog.site.com", url: "https://blog.site.com/x" },
  { rank: 7, domain: "site.com", url: "https://site.com/" },
];
assert.equal(findRank(rows, "www.site.com")?.rank, 4, "alt alan adı sayılır, ilk eşleşme döner");
assert.equal(findRank(rows, "baskasite.com"), null);
assert.equal(findRank([{ rank: 2, domain: "", url: "https://www.yok.com/a" }], "yok.com")?.rank, 2, "domain boşsa url'den");
assert.equal(findRank(rows, "ite.com"), null, "sonek benzerliği eşleşmez");
console.log("check-free-rank: ok");
