// AI marka algısı: alıntı doğrulaması ve süzme. Çalıştır: node --experimental-strip-types scripts/check-perception-ai.mjs
import assert from "node:assert/strict";
import { parsePerception, pickAnswers } from "../lib/perception-ai.ts";

const answers = [
  { engine: "openai", prompt: "en iyi banka?", text: "Akbank **uygun faizli** kredi sunar. Ancak X Bank'ın masrafları yüksek bulunuyor.", sources: ["sikayetvar.com"] },
  { engine: "anthropic", prompt: "dijital banka?", text: "X Bank mobil uygulaması hızlı ve kolay.", sources: [] },
  { engine: "google", prompt: "hava nasıl?", text: "Bugün güneşli.", sources: [] },
];
assert.equal(pickAnswers(answers, ["X Bank", "Akbank"]).length, 2, "markasız cevap AI'a gitmez");

const p = parsePerception(
  {
    attributes: [
      { name: "Fiyat", brands: [
        { brand: "x bank", stance: "Olumsuz", quote: "X Bank'ın masrafları yüksek", answer: 0 },
        { brand: "Akbank", stance: "olumlu", quote: "Akbank uygun faizli kredi sunar", answer: 0 },
        { brand: "Uydurma Bank", stance: "olumlu", quote: "Akbank uygun faizli", answer: 0 },
      ] },
      { name: "Uygulama", brands: [
        { brand: "X Bank", stance: "olumlu", quote: "en iyi uygulama X Bank'ta", answer: 1 },
        { brand: "X Bank", stance: "harika", quote: "mobil uygulaması hızlı", answer: 1 },
      ] },
    ],
    objections: [
      { text: "Masraflar yüksek", quote: "masrafları yüksek bulunuyor", answer: 0 },
      { text: "Uydurma", quote: "X Bank batıyor", answer: 0 },
      { text: "Numara yok", quote: "masrafları yüksek", answer: 9 },
    ],
  },
  answers,
  ["X Bank", "Akbank"],
);
assert.deepEqual(p.attributes.map((a) => a.name), ["Fiyat"], "alıntısı tutmayan ya da geçersiz durumlu satır atılır; boş konu kalmaz");
assert.deepEqual(p.attributes[0].brands.map((b) => [b.brand, b.stance]), [["X Bank", "olumsuz"], ["Akbank", "olumlu"]], "marka adı kayıttaki haliyle; bilinmeyen marka atılır; markdown yıldızı alıntıyı bozmaz");
assert.deepEqual(p.objections.map((o) => o.text), ["Masraflar yüksek"], "uydurma alıntı ve geçersiz cevap numarası atılır");
assert.deepEqual(p.objections[0].sources, ["sikayetvar.com"]);
assert.deepEqual(parsePerception(null, answers, ["X Bank"]), { attributes: [], objections: [] });
{
  const a = [{ engine: "openai", prompt: "mama?", text: "Pro Plan Sterilised kısır kediler için uygundur; Hill's Science Plan ise pahalıdır.", sources: [] }];
  const q = parsePerception({ attributes: [{ name: "Fiyat", brands: [
    { brand: "Purina Pro Plan", stance: "olumlu", quote: "Pro Plan Sterilised kısır kediler için uygundur", answer: 0 },
    { brand: "Hill's Science Plan", stance: "olumsuz", quote: "Hill's Science Plan ise pahalıdır", answer: 0 },
  ] }] }, a, ["Purina", "Hill's"], ["Pro Plan"]);
  assert.deepEqual(q.attributes[0].brands.map((b) => b.brand), ["Purina", "Hill's"], "alt marka kendi markaya, 'marka + ürün adı' markaya düşer");
}
{
  const a = [{ engine: "openai", prompt: "q", text: "Reflex mamaları uygun fiyatlı ve geniş bir ürün yelpazesi sunuyor.", sources: [] }];
  const q = parsePerception({ attributes: [{ name: "Fiyat", brands: [
    { brand: "Reflex", stance: "olumlu", quote: "Reflex mamaları uygun fiyatlı, geniş ürün yelpazesi sunuyor", answer: 0 },
    { brand: "Purina", stance: "olumsuz", quote: "Purina mamaları çok pahalı ve kalitesiz", answer: 0 },
  ] }] }, a, ["Purina", "Reflex"]);
  assert.deepEqual(q.attributes[0].brands.map((b) => b.brand), ["Reflex"], "küçük değişiklikli alıntı kalır, cevapta olmayan iddia düşer");
}
console.log("check-perception-ai: ok");
{
  const ans = [
    { engine: "openai", prompt: "q1", text: "X Bank kartı iyi ama yıllık ücreti yüksek.", sources: [] },
    { engine: "anthropic", prompt: "q2", text: "X Bank'ın yıllık ücreti yüksek bulunuyor.", sources: [] },
    { engine: "google", prompt: "q3", text: "X Bank hızlıdır.", sources: [] },
  ];
  const p2 = parsePerception({ objections: [{ text: "Ücret yüksek", mentions: [{ answer: 0, quote: "yıllık ücreti yüksek" }, { answer: 1, quote: "yıllık ücreti yüksek bulunuyor" }, { answer: 2, quote: "ücreti çok yüksek uydurma" }] }] }, ans, ["X Bank"]);
  assert.equal(p2.objections[0].count, 2, "yalnızca doğrulanan alıntılar sayılır");
  assert.equal(p2.objections[0].of, 3, "payda: markanın geçtiği cevaplar");
  console.log("check-perception-ai count: ok");
}
{
  const ans = [
    { engine: "openai", prompt: "q1", text: "X Bank uygulaması hızlı ve kolay.", sources: [] },
    { engine: "anthropic", prompt: "q2", text: "X Bank uygulaması bazen yavaş kalıyor.", sources: [] },
  ];
  const p3 = parsePerception({ attributes: [{ name: "Uygulama", brands: [{ brand: "X Bank", mentions: [
    { answer: 0, quote: "X Bank uygulaması hızlı ve kolay", stance: "olumlu" },
    { answer: 1, quote: "X Bank uygulaması bazen yavaş", stance: "olumsuz" },
    { answer: 1, quote: "X Bank uygulaması bazen yavaş kalıyor", stance: "olumsuz" },
    { answer: 0, quote: "X Bank uygulaması çöküyor uydurma", stance: "olumsuz" },
  ] }] }] }, ans, ["X Bank"]);
  const c = p3.attributes[0].brands[0];
  assert.deepEqual([c.score, c.n, c.stance], [50, 2, "nötr"], "puan doğrulanan, cevap başına bir anılmadan");
  console.log("check-perception-ai score: ok");
}
