// Blok blok rapor düzeni. Çalıştır: node --experimental-strip-types scripts/check-report-layout.mjs
import assert from "node:assert/strict";
import { sanitizeLayout, move, missingBlocks, TEMPLATES, REPORT_BLOCKS, MONTHLY_TEMPLATES, MONTHLY_BLOCKS, itemKey } from "../lib/report-layout.ts";

assert.deepEqual(sanitizeLayout(null), TEMPLATES.tam.layout, "bozuk → tam rapor");
assert.deepEqual(sanitizeLayout([]), TEMPLATES.tam.layout, "boş → tam rapor");
assert.deepEqual(sanitizeLayout([{ id: "skor" }, { id: "skor" }, { id: "yok" }, { id: "__proto__" }, "x", null]), [{ id: "skor" }], "tekrar/bilinmeyen atılır");
const n = sanitizeLayout([{ id: "not", key: "a", title: "T".repeat(500), text: "<script>" }, { id: "not", key: "a", title: "2", text: "" }, { id: "not", key: "Bad Key!", title: "", text: "" }]);
assert.equal(n.length, 1, "aynı anahtarlı not bir kez, geçersiz anahtar atılır");
assert.equal(n[0].title.length, 120);
assert.equal(n[0].text, "<script>", "metin olduğu gibi saklanır (düz metin basılır)");
assert.deepEqual(move([{ id: "skor" }, { id: "ozet" }], 0, 1), [{ id: "ozet" }, { id: "skor" }]);
assert.deepEqual(move([{ id: "skor" }, { id: "ozet" }], 0, -1), [{ id: "skor" }, { id: "ozet" }], "sınırda değişmez");
assert.equal(missingBlocks(TEMPLATES.tam.layout).length, 0, "tam rapor tüm blokları içerir");
assert.ok(missingBlocks(TEMPLATES.yonetici.layout).includes("ozet"));
assert.equal(Object.keys(REPORT_BLOCKS).length, TEMPLATES.tam.layout.length);
for (const t of Object.values(TEMPLATES)) assert.deepEqual(sanitizeLayout(t.layout), t.layout, "şablonlar geçerli");
assert.equal(itemKey({ id: "not", key: "ilk", title: "", text: "" }), "not:ilk");
assert.deepEqual(sanitizeLayout([{ id: "puan" }, { id: "skor" }], "aylik"), [{ id: "puan" }], "aylıkta son test bloğu atılır");
assert.deepEqual(sanitizeLayout([{ id: "puan" }], "rapor"), TEMPLATES.tam.layout, "raporda aylık bloğu atılır");
assert.deepEqual(sanitizeLayout(null, "aylik"), MONTHLY_TEMPLATES.tam.layout);
assert.equal(missingBlocks(MONTHLY_TEMPLATES.tam.layout, "aylik").length, 0, "tam aylık tüm blokları içerir");
assert.equal(Object.keys(MONTHLY_BLOCKS).length, MONTHLY_TEMPLATES.tam.layout.length);
for (const t of Object.values(MONTHLY_TEMPLATES)) assert.deepEqual(sanitizeLayout(t.layout, "aylik"), t.layout, "aylık şablonlar geçerli");
console.log("check-report-layout: ok");
