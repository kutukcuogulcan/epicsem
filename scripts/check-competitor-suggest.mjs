// Takip edilmeyen olası rakipler. Çalıştır: node --experimental-strip-types scripts/check-competitor-suggest.mjs
import assert from "node:assert/strict";
import { nameOf, suggestCompetitors } from "../lib/competitor-suggest.ts";

const run = (text, urls) => ({ engine: "openai", model: "m", promptText: "q", topic: "", branded: false, mentioned: false, position: null, sentiment: null, responseText: text, citations: urls.map((url) => ({ url, domain: new URL(url).hostname, isOwnDomain: url.includes("ben.com") })) });
const runs = [
  run("En iyileri Royal Canin ve Acana. Hürriyet'e göre…", ["https://www.royal-canin.com.tr/a", "https://www.hurriyet.com.tr/x", "https://acana.com/1", "https://trendyol.com/p-1"]),
  run("Royal Canin öne çıkıyor; Trendyol'da ucuz.", ["https://royal-canin.com.tr/b", "https://www.hurriyet.com.tr/y", "https://acana.com/2", "https://www.trendyol.com/p-2", "https://ben.com/a"]),
  run("Kaynak: petbilgi blog", ["https://petbilgi.com/a"]),
  run("Petbilgi'ye göre…", ["https://petbilgi.com/b"]),
];
const s = suggestCompetitors(runs, "ben.com", ["acana.com"]);
assert.deepEqual(s.map((x) => x.domain), ["royal-canin.com.tr", "petbilgi.com"], "takip edilen, haber sitesi, pazar yeri ve tek cevaplık site önerilmez");
assert.deepEqual(s[0], { name: "Royal Canin", domain: "royal-canin.com.tr", cited: 2, mentioned: 2 });
assert.equal(nameOf("shop.marka.com"), "Marka");
assert.equal(nameOf("garantibbva.com.tr"), "Garantibbva");
console.log("check-competitor-suggest: ok");
