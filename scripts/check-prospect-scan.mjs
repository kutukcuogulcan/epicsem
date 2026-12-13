// Toplu satış taraması. Çalıştır: node --experimental-strip-types scripts/check-prospect-scan.mjs
import assert from "node:assert/strict";
import { parseFirms, firmReport } from "../lib/prospect-scan.ts";

const firms = parseFirms("Gülüş Klinik, gulusklinik.com\nhttps://www.dentpark.com.tr/iletisim\n\nsadece metin\ngulusklinik.com\nAğız Dünyası; agizdunyasi.com");
assert.deepEqual(firms, [
  { name: "Gülüş Klinik", domain: "gulusklinik.com" },
  { name: "Dentpark", domain: "dentpark.com.tr" },
  { name: "Ağız Dünyası", domain: "agizdunyasi.com" },
]);

const run = (engine, promptText, responseText) => ({ engine, model: "m", promptText, topic: "Genel", branded: false, mentioned: false, position: null, sentiment: null, responseText, citations: [] });
const runs = [
  run("openai", "İstanbul'da en iyi diş kliniği?", "Dentpark öne çıkıyor. Ağız Dünyası da iyi bir seçenek."),
  run("anthropic", "İstanbul'da en iyi diş kliniği?", "Dentpark'ı öneririm."),
  run("openai", "İmplant için hangi klinik?", "Gülüş Klinik implantta deneyimli. Dentpark da var."),
  run("anthropic", "İmplant için hangi klinik?", "Ağız Dünyası uygun fiyatlı."),
];

const g = firmReport(runs, firms, "gulusklinik.com");
assert.equal(g.answers, 4);
assert.equal(g.mentioned, 1);
assert.equal(g.bestRank, 1);
assert.deepEqual(g.byEngine, [{ engine: "openai", answers: 2, mentioned: 1 }, { engine: "anthropic", answers: 2, mentioned: 0 }]);
assert.deepEqual(g.rivals, [{ name: "Dentpark", mentioned: 3 }, { name: "Ağız Dünyası", mentioned: 2 }]);
assert.deepEqual(g.questions, [
  { text: "İstanbul'da en iyi diş kliniği?", mentioned: false, leader: "Dentpark" },
  { text: "İmplant için hangi klinik?", mentioned: true, leader: "Gülüş Klinik" },
]);
assert.equal(g.quote.own, true);
assert.match(g.quote.text, /implantta deneyimli/);

// Hiç anılmayan firma: alıntı öndeki rakipten
const runs2 = runs.slice(0, 2);
const g2 = firmReport(runs2, firms, "gulusklinik.com");
assert.equal(g2.mentioned, 0);
assert.equal(g2.bestRank, null);
assert.equal(g2.quote.own, false);
assert.match(g2.quote.text, /Dentpark/);

assert.equal(firmReport(runs, firms, "yok.com"), null);
console.log("prospect-scan ok");
