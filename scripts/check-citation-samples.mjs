// Atıf modeli örnekleri: etiketleme, özellik, CSV. Çalıştır: node --experimental-strip-types scripts/check-citation-samples.mjs
import assert from "node:assert/strict";
import * as cheerio from "cheerio";
import { buildSamples, featuresOf, normUrl, overlap, samplesCsv } from "../lib/citation-samples.ts";

assert.equal(normUrl("https://www.Ornek.com/kart/?utm_source=x#a"), "ornek.com/kart");
assert.equal(normUrl("https://ornek.com/"), "ornek.com");
assert.equal(normUrl("çöp"), "");

const s = buildSamples(["https://a.com/x", "https://www.b.com/y/?utm_medium=z", "https://a.com/x/"], ["https://b.com/y", "https://c.com/z"]);
assert.deepEqual(s.map((r) => [normUrl(r.url), r.cited]), [["b.com/y", true], ["c.com/z", true], ["a.com/x", false]], "tekrar yok, gösterilen 1, yalnız bulunan 0");

assert.equal(overlap("kredi kartı", "Kredi kartları karşılaştırması"), 1, "Türkçe ek kökten eşleşir");
assert.equal(overlap("en iyi kredi kartı", "Kredi kartları"), 0.667, "kısa kelime sayılmaz, eksik kelime düşürür");
assert.equal(overlap("ev kredisi faiz", "araba lastiği"), 0);

const $ = cheerio.load(`<html><head><title>Kredi kartı nasıl seçilir?</title><script type="application/ld+json">{"@type":"FAQPage"}</script></head>
<body><article><h1>Kredi kartı</h1><h2>Hangi kart?</h2><p>Kredi kartı seçerken aidat ve faize bak.</p><table><tr><td>a</td></tr></table></article></body></html>`);
const f = featuresOf($, "https://ornek.com/rehber/kredi-karti", "kredi kartı nasıl seçilir");
assert.equal(f.faq_schema, 1);
assert.equal(f.tables, 1);
assert.equal(f.url_depth, 2);
assert.equal(f.match_title, 1);
assert.ok(f.words > 5 && typeof f.citability === "number" && "cit_faq" in f, "citability kontrolleri özellik olur");

const csv = samplesCsv([{ id: 1, engine: "chatgpt", prompt: 'a "b", c', url: "https://x.com/p", cited: true, createdAt: "2026-12-27", features: { words: 3 } }, { id: 2, engine: "claude", prompt: "d", url: "https://y.com", cited: false, createdAt: "2026-12-27", features: { tables: 1 } }]);
assert.equal(csv.split("\n")[0], "id,engine,prompt,url,domain,created_at,tables,words,cited");
assert.ok(csv.includes('"a ""b"", c"') && csv.includes(",x.com,") && csv.trim().endsWith(",1,,0"));
console.log("check-citation-samples: ok");
