// Konu × marka tablosu öz-denetimi. Çalıştır: node --experimental-strip-types scripts/check-topic-matrix.mjs
import assert from "node:assert/strict";
import { topicMatrix } from "../lib/topic-matrix.ts";
const r = (topic, mentioned, text) => ({ topic, mentioned, responseText: text, promptText: topic + " soru", engine: "chatgpt" });
const m = topicMatrix(
  [r("Kedi maması", false, "Royal Canin ve Hill's öne çıkıyor."), r("Kedi maması", true, "Purina ve Royal Canin."), r("Köpek maması", true, "Purina Pro Plan iyi."), r("", false, "Hiçbiri")],
  { name: "Purina" },
  [{ name: "Royal Canin" }, { name: "Hill's" }]
);
const kedi = m.find((x) => x.topic === "Kedi maması");
assert.deepEqual(kedi.hits, [1, 2, 1]); assert.equal(kedi.leader, 1); assert.equal(kedi.gap, 0.5);
assert.equal(m[0].topic, "Kedi maması"); // en büyük fark önce
assert.equal(m.find((x) => x.topic === "Genel").leader, null);
assert.equal(m.find((x) => x.topic === "Köpek maması").gap, 0);
console.log("topic-matrix ok");
