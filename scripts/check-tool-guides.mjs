// Rehber çapaları: /rehber bağlantıları araç sayfasındaki bölümlere denk gelmeli (benzersiz, boş değil).
import assert from "node:assert/strict";
import { TOOL_GUIDES } from "../lib/tool-guides.ts";
const anchorOf = (h) => h.toLocaleLowerCase("tr").replace(/[çğıöşü]/g, (c) => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" })[c]).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
assert.equal(anchorOf("Mobil mi masaüstü mü?"), "mobil-mi-masaustu-mu");
for (const g of TOOL_GUIDES) {
  const a = g.sections.map((s) => anchorOf(s.h));
  assert.ok(a.every(Boolean), g.slug);
  assert.equal(new Set(a).size, a.length, `${g.slug} çapa tekrarı`);
}
assert.equal(new Set(TOOL_GUIDES.map((g) => g.slug)).size, 5);
console.log("check-tool-guides: ok");
const { ARTICLES } = await import("../lib/articles.ts");
for (const a of ARTICLES) {
  assert.ok(TOOL_GUIDES.some((g) => g.slug === a.tool), `${a.slug} araç yok`);
  assert.match(a.updated, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(new Set(a.sections.map((s) => anchorOf(s.h))).size, a.sections.length, `${a.slug} çapa tekrarı`);
}
assert.equal(new Set(ARTICLES.map((a) => a.slug)).size, ARTICLES.length);
console.log("check-tool-guides (yazılar): ok");
