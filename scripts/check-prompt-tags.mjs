// Soru etiketleri. Çalıştır: node --experimental-strip-types scripts/check-prompt-tags.mjs
import assert from "node:assert/strict";
import { autoTags, cleanTags, tagsOf } from "../lib/prompt-tags.ts";

assert.deepEqual(autoTags("Sınırlı bir bütçeyle en iyi kedi maması hangisi?", false), ["Markasız", "Karşılaştırma", "Satın alma", "Bütçe"]);
assert.deepEqual(autoTags("X Bank kredi kartı nedir, nasıl başvurulur?", true), ["Markalı", "Bilgi"]);
assert.ok(autoTags("İstanbul'da en iyi diş kliniği", false).includes("Yerel"));
assert.ok(!autoTags("Ekonomi haberleri", false).includes("Bütçe"), "ekonomik ≠ ekonomi");
assert.deepEqual(cleanTags([" Kampanya ", "kampanya", "", 3, "x".repeat(40)]), ["Kampanya", "x".repeat(30)]);
assert.deepEqual(tagsOf("soru nedir", false, { "soru nedir": ["Öncelikli"] }), ["Öncelikli", "Markasız", "Bilgi"]);
console.log("check-prompt-tags: ok");
