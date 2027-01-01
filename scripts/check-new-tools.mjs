// Kelime Trendleri, SERP Sensörü, İç Linkleme hesapları: node --experimental-strip-types scripts/check-new-tools.mjs
import assert from "node:assert/strict";
import { parseHistoricalMetrics, seasonality, parseKeywordList } from "../lib/keyword-trends.ts";
import { serpChange, serpSensor, sensorLevel } from "../lib/serp-sensor.ts";
import { internalLinkPlan } from "../lib/internal-links.ts";

// --- Kelime Trendleri ---
const vols = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"].map((month, i) => ({ month, year: "2026", monthlySearches: String(i < 6 ? 100 : 400) }));
const [t] = parseHistoricalMetrics({ results: [{ text: "arsa", keywordMetrics: { avgMonthlySearches: "250", monthlySearchVolumes: [...vols].reverse().concat([{ month: "UNSPECIFIED", year: "2026" }]) } }] });
assert.equal(t.keyword, "arsa");
assert.equal(t.avg, 250);
assert.equal(t.months.length, 12);
assert.equal(t.months[0].ym, "2026-01");
assert.equal(t.months[11].ym, "2026-12");
const s = seasonality(t.months);
assert.equal(s.peak, "Temmuz 2026");
assert.equal(s.low, "Ocak 2026");
assert.equal(s.change3m, 0); // son 3 ay ile önceki 3 ay ikisi de 400
assert.equal(s.seasonal, true);
assert.deepEqual(seasonality([]), { peak: null, low: null, change3m: null, seasonal: false });
assert.deepEqual(parseKeywordList("Arsa, arsa\nimarlı arsa, x"), ["arsa", "imarlı arsa"]);
assert.deepEqual(parseHistoricalMetrics({}), []);

// --- SERP Sensörü ---
const top = (urls) => ({ top: urls.map((u, i) => ({ p: i + 1, d: u.split("/")[0], u: `https://${u}`, t: u })), ai: false, paa: [] });
const ten = Array.from({ length: 10 }, (_, i) => `s${i}.com/`);
assert.equal(serpChange(top(ten), top(ten)), 0);
assert.equal(serpChange(top(ten), top(Array.from({ length: 10 }, (_, i) => `n${i}.com/`))), 10);
const swapped = [ten[1], ten[0], ...ten.slice(2)];
assert.equal(serpChange(top(ten), top(swapped)), 0.2); // iki sonuç yer değiştirdi: |1-2|+|2-1| = 2 → 2/11
assert.equal(sensorLevel(0.2), "Sakin");
assert.equal(sensorLevel(6), "Çok hareketli");
const rows = [
  { keywordId: 1, keyword: "arsa", at: "2026-12-28T06:00:00Z", serp: top(ten) },
  { keywordId: 1, keyword: "arsa", at: "2026-12-29T06:00:00Z", serp: top(swapped) },
  { keywordId: 2, keyword: "tarla", at: "2026-12-29T06:00:00Z", serp: { ...top(ten), ai: true } },
];
const r = serpSensor(rows);
assert.equal(r.tracked, 2);
assert.equal(r.days.length, 1);
assert.equal(r.days[0].date, "2026-12-29");
assert.equal(r.today, 0.2);
assert.equal(r.aiShare, 50);
assert.equal(r.keywords.length, 1); // tek kontrolü olan kelime karşılaştırılamaz
assert.deepEqual(serpSensor([]).days, []);

// --- İç Linkleme ---
const page = (url, title, inlinks, outTo = [], extra = {}) => ({ url, statusCode: 200, indexable: true, title: `${title} | Nova`, h1: null, wordCount: 500, issues: [], metrics: { inlinks, orphan: false, outLinks: outTo.map((to) => ({ to, anchor: "", nofollow: false, external: false })) }, ...extra });
const plan = internalLinkPlan([
  page("https://x.com/", "Nova Arsa | Ana sayfa", 0),
  page("https://x.com/imarli-arsa", "İmarlı arsa nedir", 0),
  page("https://x.com/arsa-fiyatlari", "Arsa fiyatları 2026", 5, ["https://x.com/imarli-arsa/"]),
  page("https://x.com/imar-durumu", "İmar durumu ve imarlı arsa sorgulama", 4),
  page("https://x.com/iletisim", "İletişim", 3),
  page("https://x.com/yok", "Kırık", 0, [], { statusCode: 404 }),
]);
assert.equal(plan.pages, 5);
assert.equal(plan.targets[0].url, "https://x.com/imarli-arsa"); // ana sayfa hedef olmaz
assert.equal(plan.targets[0].sources[0].url, "https://x.com/imar-durumu"); // en çok ortak kelime
assert.ok(!plan.targets[0].sources.some((x) => x.url === "https://x.com/arsa-fiyatlari")); // zaten link veriyor
assert.ok(!plan.targets[0].sources.some((x) => x.url === "https://x.com/iletisim")); // yalnızca her başlıktaki "Nova" ortak, sayılmaz
console.log("ok");
