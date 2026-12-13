// Marka eşleştirme (Türkçe harf sınırları). Çalıştır: node --experimental-strip-types scripts/check-text-match.mjs
import assert from "node:assert/strict";
import { brandMentioned } from "../lib/text-match.ts";

const m = (t, n) => brandMentioned(t, { name: n });
assert.equal(m("Ağız Dünyası da iyi.", "Ağız Dünyası"), true); // Türkçe harfle biten ad
assert.equal(m("Şok marketler ucuz.", "Şok"), true); // Türkçe harfle başlayan ad
assert.equal(m("ÜLKER çikolata", "Ülker"), true);
assert.equal(m("İşbank’ın kartı", "İşbank"), true); // ek
assert.equal(m("şoke oldu", "Şok"), false); // kelime içi değil
assert.equal(m("mikrobiyoloji", "Mikro"), false);
console.log("text-match ok");
