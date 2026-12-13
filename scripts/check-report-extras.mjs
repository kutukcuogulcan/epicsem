// Rapor ek göstergeleri (trend, KPI, kaynak türleri). Çalıştır: node --experimental-strip-types scripts/check-report-extras.mjs
import assert from "node:assert/strict";
import { reportExtras } from "../lib/report-extras.ts";

const s = (vis, sov, pos = 2, sen = 60) => [{ brand: "Biz", domain: "www.biz.com", visibility: vis, shareOfVoice: sov, avgPosition: pos, avgSentiment: sen, citationCount: 0 }, { brand: "Rakip", domain: "rakip.com", visibility: 0.9, shareOfVoice: 0.5, avgPosition: 1, avgSentiment: 70, citationCount: 0 }];
const runs = [
  { createdAt: "2026-11-01T00:00:00.000Z", country: "TR", summaries: s(0.4, 0.2), sourceDistribution: [] },
  { createdAt: "2026-11-05T00:00:00.000Z", country: "DE", summaries: s(0.9, 0.9), sourceDistribution: [] },
  { createdAt: "2026-11-10T00:00:00.000Z", country: "TR", summaries: s(0.5, 0.25, 3, 55), sourceDistribution: [] },
  { createdAt: "2026-11-20T00:00:00.000Z", country: "TR", summaries: s(0.6, 0.3, 1.5, 65), sourceDistribution: [
    { domain: "a.com", count: 3, type: "Editorial", citationShare: 0, citationRate: 0, chatsCited: 0 },
    { domain: "b.com", count: 1, type: "Editorial", citationShare: 0, citationRate: 0, chatsCited: 0 },
    { domain: "biz.com", count: 4, type: "You", citationShare: 0, citationRate: 0, chatsCited: 0 },
    { domain: "c.gov", count: 0, type: "Government", citationShare: 0, citationRate: 0, chatsCited: 0 },
  ] },
  { createdAt: "2026-11-25T00:00:00.000Z", country: "TR", summaries: s(0.1, 0.1), sourceDistribution: [] },
];
const x = reportExtras(runs, "biz.com", "2026-11-20T00:00:00.000Z", "TR");
assert.deepEqual(x.trend.map((t) => t.visibility), [0.4, 0.5, 0.6], "başka ülke ve rapordan sonraki test yok");
assert.deepEqual(x.kpi, { visibility: 0.6, shareOfVoice: 0.3, avgPosition: 1.5, avgSentiment: 65 }, "www'li alan adı eşleşir, rakip değil");
assert.equal(x.prevKpi.avgPosition, 3, "önceki test aynı ülkeden");
assert.deepEqual(x.sourceMix.map((m) => [m.type, m.count]), [["Editorial", 4], ["You", 4]].sort((a, b) => b[1] - a[1]));
assert.ok(!x.sourceMix.some((m) => m.type === "Government"), "0 atıflı tür listelenmez");
assert.equal(x.sourceMix.reduce((a, m) => a + m.share, 0), 1);
assert.deepEqual(x.topSources.map((t) => [t.domain, t.count, t.share]), [["a.com", 3, 3 / 8], ["biz.com", 4, 4 / 8], ["b.com", 1, 1 / 8]].sort((p, q) => q[1] - p[1]), "0 atıflı site yok, çoktan aza");
assert.deepEqual(x.sov, { at: ["2026-11-01T00:00:00.000Z", "2026-11-10T00:00:00.000Z", "2026-11-20T00:00:00.000Z"], rows: [{ brand: "Biz", own: true, values: [0.2, 0.25, 0.3] }, { brand: "Rakip", own: false, values: [0.5, 0.5, 0.5] }] }, "sen önce, sonra rakipler; son testler");
const r2 = [{ createdAt: "2026-12-01T00:00:00.000Z", country: "TR", summaries: s(0.5, 0.2), sourceDistribution: [{ domain: "onedio.com", count: 2, type: "Corporate", citationShare: 0, citationRate: 0, chatsCited: 2 }] }];
assert.equal(reportExtras(r2, "biz.com", "2026-12-01T00:00:00.000Z").topSources[0].type, "Editorial", "eski kayıttaki tür güncellenir");
assert.equal(reportExtras(r2, "biz.com", "2026-12-01T00:00:00.000Z", "TR", { "onedio.com": "Corporate" }).topSources[0].type, "Corporate", "elle verilen tür korunur");
const e = reportExtras([], "biz.com", "2026-11-20T00:00:00.000Z");
assert.deepEqual(e, { trend: [], kpi: null, prevKpi: null, sourceMix: [], topSources: [], sov: undefined }, "test yoksa boş");
const first = reportExtras(runs, "biz.com", "2026-11-01T00:00:00.000Z");
assert.equal(first.prevKpi, null, "ilk testte önceki yok");
console.log("check-report-extras: ok");
