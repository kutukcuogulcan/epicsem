// Maya/Peec tarzı GEO özeti: olgular ve AI cevabının doğrulanması. Çalıştır: node --experimental-strip-types scripts/check-geo-summary.mjs
import assert from "node:assert/strict";
import { buildGeoReport } from "../lib/geo-report.ts";
import { summaryFacts, summaryPrompt, parseSummary } from "../lib/geo-summary.ts";

const run = (engine, q, text, cites = []) => ({ engine, model: "m", promptText: q, topic: "Genel", responseText: text, mentioned: /Purina/.test(text), position: null, sentiment: null, citations: cites, branded: false });
const runs = [
  run("openai", "en iyi kedi maması", "Royal Canin ve Purina öne çıkar.", [{ url: "https://akakce.com/a", domain: "akakce.com" }]),
  run("anthropic", "en iyi kedi maması", "Royal Canin iyidir.", [{ url: "https://akakce.com/b", domain: "akakce.com" }]),
];
const r = buildGeoReport(runs, { name: "Purina", domain: "purina.com.tr" }, [{ name: "Royal Canin", domain: "royalcanin.com" }]);
const facts = summaryFacts("Purina", r, null, ["Royal Canin iyidir."]);
assert.match(facts, /Görünürlük %50/);
assert.match(facts, /akakce\.com \(1\)/);
assert.match(facts, /Karşılaştırılacak önceki test yok/);
assert.match(summaryPrompt(facts), /uydurma/);

const ok = parseSummary({ headline: "Purina 2 cevabın 1'inde anılıyor.", cause: "null", urgentAction: "Akakce listelemesini güncelle.", actions: [{ action: "Soruyu cevaplayan sayfa yayınla", why: "1/2 motorda yok", impact: "çok", effort: "düşük" }, { action: "", why: "boş iş atılır" }] });
assert.equal(ok.cause, null, '"null" metni boş sayılır');
assert.equal(ok.actions.length, 1);
assert.equal(ok.actions[0].impact, "orta", "bilinmeyen etiket varsayılana düşer");
assert.equal(parseSummary({ actions: [] }), null, "başlıksız özet geçersiz");
console.log("check-geo-summary: ok");
{
  const vague = parseSummary({ headline: "h", actions: [
    { action: "Kaynaklarda sayfaların bulunup bulunmadığını kontrol edin.", why: "w" },
    { action: "Konuyu bir sonraki testte yeniden ölçün; sinyal olarak not edin.", why: "w" },
    { action: "\"Kart aidatı nasıl iade alınır\" başlıklı bir rehber yayınlayın.", why: "w" },
  ] });
  assert.deepEqual(vague.actions.map((a) => a.action.slice(0, 5)), ["\"Kart"], "yalnızca bakmayı söyleyen işler atılır");
  console.log("check-geo-summary vague: ok");
}
{
  const a = parseSummary({ headline: "h", actions: [], articles: [
    { title: "Masrafsız vadesiz hesap hangi bankalarda var?", keyword: "masrafsız vadesiz hesap", topic: "Vadesiz hesap", questions: ["Masrafsız vadesiz hesap veren en iyi dijital bankaları öner."] },
    { title: "Sorusuz yazı", keyword: "x", topic: "", questions: [] },
  ] });
  assert.equal(a.articles.length, 1, "sorusu olmayan yazı önerisi atılır");
  console.log("check-geo-summary articles: ok");
}
{
  const a = parseSummary({ headline: "h", actions: [], articles: [
    { title: "A yazısı", keyword: "a", topic: "t", questions: ["Soru 1?"] },
    { title: "B yazısı", keyword: "b", topic: "t", questions: ["Soru 1?"] },
    { title: "C yazısı", keyword: "c", topic: "t", questions: ["Soru 2?"] },
  ] });
  assert.deepEqual(a.articles.map((x) => x.title), ["A yazısı", "C yazısı"], "aynı soruya ikinci yazı atılır");
  console.log("check-geo-summary dedup: ok");
}
{
  const long = parseSummary({ headline: "h", cause: "kelime ".repeat(80), actions: [] });
  assert.ok(long.cause.endsWith("kelime…"), "kelime ortasında kesilmez");
  console.log("check-geo-summary cut: ok");
}
