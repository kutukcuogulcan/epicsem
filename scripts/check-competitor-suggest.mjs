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
assert.deepEqual(s.map((x) => x.domain), ["royal-canin.com.tr"], "takip edilen, haber sitesi, pazar yeri, tek cevaplık site ve adı yalnızca cümle başında geçen site önerilmez");
assert.deepEqual(s[0], { name: "Royal Canin", domain: "royal-canin.com.tr", cited: 2, mentioned: 2 });
assert.equal(nameOf("shop.marka.com"), "Marka");
assert.equal(nameOf("garantibbva.com.tr"), "Garantibbva");
{
  const r2 = [
    run("Ben markası ve WSAVA önerir. Ekspertiz raporu alın.", ["https://ben.com.tr/x", "https://wsava.org/a", "https://ekspertiz.app/a"]),
    run("## Ekspertiz\n- Ekspertiz şart; ben iyi.", ["https://ben.com.tr/y", "https://wsava.org/b", "https://ekspertiz.app/b"]),
  ];
  assert.deepEqual(suggestCompetitors(r2, "ben.com", [], 6, ["Ben"]), [], "markanın kendi başka sitesi, .org kurum ve sıradan kelime olan ad önerilmez");
}
console.log("check-competitor-suggest: ok");
