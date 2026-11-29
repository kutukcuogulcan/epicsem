// İçerik optimizasyonu: kanıtsız öneri atılır, bilinmeyen rakam işaretlenir. Çalıştır: node --experimental-strip-types scripts/check-page-optimize.mjs
import assert from "node:assert/strict";
import { flagUnknownNumbers, parseEdits } from "../lib/page-optimize.ts";

const rival = "Kredi kartı aidatı yıllık 450 TL'dir. Başvuru 5 dakikada mobil uygulamadan yapılır.";
const own = "Kartımızın aidatı yoktur. Başvuru şubeden yapılır.";
const edits = parseEdits({ edits: [
  { kind: "ekle", where: "başa", heading: "Aidat var mı?", draft: "Kartımızın aidatı yoktur; başvuru 10 dakika sürer.", why: "Rakip aidatı açıkça yazıyor", rivalQuote: "Kredi kartı aidatı yıllık 450 TL'dir" },
  { kind: "değiştir", where: "x", heading: "y", draft: "z metni", why: "w", rivalQuote: "rakipte olmayan uydurma bir cümle burada" },
  { kind: "garip", where: "x", heading: "Başvuru", draft: "Başvuru şubeden yapılır.", why: "w", rivalQuote: "Başvuru 5 dakikada mobil uygulamadan yapılır" },
] }, rival, own);
assert.equal(edits.length, 2, "rakip alıntısı tutmayan öneri atılır");
assert.equal(edits[0].draft, "Kartımızın aidatı yoktur; başvuru [NEEDS: doğrula: 10] dakika sürer.", "sayfada olmayan rakam işaretlenir");
assert.equal(edits[1].kind, "ekle", "geçersiz tür 'ekle' sayılır");
assert.equal(flagUnknownNumbers("Aidat 450 TL, %20 indirim", "aidat 450 TL"), "Aidat 450 TL, [NEEDS: doğrula: %20] indirim");
assert.equal(flagUnknownNumbers("Limit 100 TL, süre 10 gün", "limit 100 TL"), "Limit 100 TL, süre [NEEDS: doğrula: 10] gün", "100 içindeki 10 değil, tek başına 10 işaretlenir");
console.log("check-page-optimize: ok");
