// Ürün görünürlüğü. Çalıştır: node --experimental-strip-types scripts/check-product-visibility.mjs
import assert from "node:assert/strict";
import { productExcerpts, countProducts } from "../lib/product-visibility.ts";

const run = (engine, t) => ({ engine, model: "m", promptText: "q", topic: "", responseText: t, mentioned: false, position: null, sentiment: null, citations: [] });
const runs = [
  run("openai", "Royal Canin Renal böbrek için iyidir. Pro Plan Sterilised da öne çıkar. Hava güzel."),
  run("anthropic", "Royal Canin Renal veteriner onaylıdır."),
];
const ex = productExcerpts(runs, ["Royal Canin", "Pro Plan"]);
assert.ok(ex.includes("Royal Canin Renal böbrek") && !ex.includes("Hava güzel"), "yalnızca marka cümleleri");
const rows = countProducts(
  { products: [
    { name: "Royal Canin Renal", brand: "Royal Canin" },
    { name: "Pro Plan Sterilised", brand: "Purina" },
    { name: "Hill's k/d", brand: "Hill's" },
    { name: "royal canin renal", brand: "Royal Canin" },
  ] },
  runs,
  "Purina"
);
assert.deepEqual(rows.map((r) => [r.name, r.answers, r.own]), [["Royal Canin Renal", 2, false], ["Pro Plan Sterilised", 1, true]], "cevaplarda geçmeyen (Hill's k/d) ve tekrar eden atılır");
assert.deepEqual(rows[0].engines, ["openai", "anthropic"]);
console.log("check-product-visibility: ok");

import { enrichProducts } from "../lib/product-visibility.ts";
{
  const run = (text, urls = [], q = "mama?") => ({ engine: "openai", model: "m", promptText: q, topic: "", branded: false, mentioned: true, position: null, sentiment: null, responseText: text, citations: urls.map((url) => ({ url, domain: new URL(url).hostname, isOwnDomain: false })) });
  const rows = [
    { name: "Pro Plan Sterilised", brand: "Purina", own: true, answers: 2, engines: ["openai"] },
    { name: "Renal", brand: "Royal Canin", own: false, answers: 2, engines: ["openai"] },
  ];
  const runs = [
    run("Pro Plan Sterilised 1.250 TL civarı, Renal 900 TL.", ["https://www.trendyol.com/p-1", "https://blog.com/a"], "kısır kedi?"),
    run("Renal öne çıkıyor. Pro Plan Sterilised da iyi.", ["https://www.trendyol.com/p-2", "https://akakce.com/x"], "böbrek?"),
  ];
  const d = enrichProducts(rows, runs, (dom) => ["trendyol.com", "akakce.com"].includes(dom));
  assert.deepEqual(d.map((x) => x.firsts), [1, 1], "her cevapta ilk geçen ürün");
  assert.deepEqual(d[0].prices, ["1.250 TL"], "aynı cümlede iki ürün: her biri kendi fiyatını alır");
  assert.deepEqual(d[1].prices, ["900 TL"]);
  assert.deepEqual(d[0].stores, ["trendyol.com", "akakce.com"], "mağazalar en çok kaynak gösterilen önce; blog değil");
  assert.deepEqual(d[0].prompts, ["kısır kedi?", "böbrek?"]);
  const b = enrichProducts([...rows, { name: "Royal Canin", brand: "Royal Canin", own: false, answers: 2, engines: [] }], runs, () => false, ["Purina", "Royal Canin"]);
  assert.deepEqual(b.map((x) => x.name), ["Pro Plan Sterilised", "Renal"], "yalnızca marka adı ürün sayılmaz");
}
console.log("check-product-visibility (enrich): ok");

// Ürün öneren cevap oranı + markasız/konu sayımı.
{
  const { productShare, enrichProducts } = await import("../lib/product-visibility.ts");
  const r = (t, branded, topic) => ({ engine: "openai", model: "m", promptText: "q", topic, branded, responseText: t, mentioned: false, position: null, sentiment: null, citations: [] });
  const rs = [r("Pro Plan Sterilised ve Renal iyi.", false, "Kedi"), r("Renal öneririm.", true, "Kedi"), r("Marka önermem.", false, "Köpek"), r("Hiçbiri.", false, "")];
  assert.deepEqual(productShare("t", rs, ["Pro Plan Sterilised", "Renal"], ["Pro Plan Sterilised"]), { at: "t", answers: 4, rate: 50, perAnswer: 1.5, own: 25 });
  assert.equal(productShare("t", [], ["x"], []).rate, 0);
  const [d] = enrichProducts([{ name: "Renal", brand: "RC", own: false, answers: 2, engines: [] }], rs, () => false);
  assert.equal(d.unbranded, 1);
  assert.deepEqual(d.topics, { Kedi: 2 });
}
console.log("check-product-visibility (share): ok");

// ChatGPT alışveriş kartları: yalnız arayüz cevaplarından, cevap başına bir kez, fiyatlar tekrarsız.
{
  const { shoppingCards } = await import("../lib/product-visibility.ts");
  const card = (title, price, domain) => ({ title, price, currency: "TRY", merchants: null, domain, url: null, image: null, rating: null });
  const r = (engine, model, products) => ({ engine, model, promptText: "q", topic: "", branded: false, responseText: "", mentioned: false, position: null, sentiment: null, citations: [], shoppingProducts: products });
  assert.deepEqual(shoppingCards([r("openai", "gpt-5", [])], ["Purina"], "purina.com.tr"), { measured: null, withCards: 0, cards: [] }, "API cevabında kart verisi yok → ölçülmedi");
  const out = shoppingCards([
    r("openai", "ChatGPT arayüzü (gpt-4o)", [card("Pro Plan Kitten", 100, "trendyol.com"), card("Pro Plan Kitten", 100, "x.com"), card("Whiskas", 50, "whiskas.com")]),
    r("openai", "ChatGPT arayüzü (gpt-4o)", [card("pro plan kitten", 120, "purina.com.tr")]),
    r("openai", "ChatGPT arayüzü (gpt-4o)", []),
    r("google", "gemini", [card("Gemini ürünü", 1, null)]),
  ], ["Pro Plan"], "purina.com.tr");
  assert.equal(out.measured, 3);
  assert.equal(out.withCards, 2);
  assert.equal(out.cards[0].title, "Pro Plan Kitten");
  assert.equal(out.cards[0].answers, 2);
  assert.equal(out.cards[0].own, true);
  assert.equal(out.cards[0].prices.length, 2);
  assert.equal(out.cards[1].own, false);
  assert.ok(!out.cards.some((c) => c.title === "Gemini ürünü"));
}
console.log("check-product-visibility (cards): ok");
