// Aylık rapor Markdown. Çalıştır: node --experimental-strip-types scripts/check-monthly-md.mjs
import assert from "node:assert/strict";
import { monthlyMarkdown } from "../lib/monthly-md.ts";

const monthly = { from: "2026-11-12T00:00:00Z", to: "2026-12-12T00:00:00Z", start: { at: "2026-11-10T00:00:00Z", visibility: 0.4 }, end: { at: "2026-12-10T00:00:00Z", visibility: 0.55 }, tests: [{ at: "2026-11-20T00:00:00Z", visibility: 0.5 }, { at: "2026-12-10T00:00:00Z", visibility: 0.55 }], done: [{ title: "Şema eklendi", at: "2026-11-25T00:00:00Z", visibilityThen: 0.5 }], published: [{ title: "Rehber", url: "https://x.com/r", at: "2026-12-01T00:00:00Z" }], next: [{ title: "Kaynak sitelere ulaş", why: "w", impact: "yüksek", status: "doing" }] };
const report = { winRate: 0.25, wonQuestions: ["A?"], lost: [{ question: "B?" }] };
const md = monthlyMarkdown({ brand: "Alfa", monthly, report });
for (const s of ["# Alfa: aylık AI görünürlük raporu", "**Değişim:** +15 puan", "| 20.11.2026 | %50 |", "- A?", "- B?", "- Şema eklendi (25.11.2026, o gün %50)", "[Rehber](https://x.com/r)", "1. **Kaynak sitelere ulaş** — Yapılıyor · etki: yüksek · w"]) assert.ok(md.includes(s), s);
assert.ok(!md.includes("## Göstergeler"), "varsayılan sırada göstergeler yok (veri de yok)");
const md2 = monthlyMarkdown({ brand: "Alfa", monthly, report: { ...report, byEngine: [{ engine: "google", answers: 3, visibility: 0.5, winRate: 0 }, { engine: "openai", answers: 3, visibility: 1, winRate: 0.5 }] },
  extras: { trend: [], kpi: { visibility: 0.55, shareOfVoice: 0.3, avgPosition: 2, avgSentiment: 61 }, prevKpi: null, sourceMix: [{ type: "Retail", count: 2, share: 1 }], topSources: [{ domain: "shop.com", type: "Retail", count: 2, chats: 1, share: 1 }], sov: { at: ["2026-11-20T00:00:00Z", "2026-12-10T00:00:00Z"], rows: [{ brand: "Alfa", own: true, values: [0.2, 0.3] }, { brand: "Beta", own: false, values: [null, 0.4] }] } },
  layout: [{ id: "sirada" }, { id: "not", key: "g", title: "Önümüzdeki ay", text: "İki sayfa" }, { id: "gostergeler" }, { id: "pay" }, { id: "motorlar" }, { id: "kaynakturu" }, { id: "siteler" }] });
assert.ok(md2.indexOf("## Sırada ne var") < md2.indexOf("## Önümüzdeki ay"), "düzen sırası");
assert.ok(!md2.includes("## Puan") && !md2.includes("## Sonuçlar"), "düzende olmayan blok yok");
assert.ok(md2.includes("**Pay (SoV):** %30") && md2.includes("- E-ticaret: %100 (2 atıf)"));
assert.ok(md2.includes("| Alfa (sen) | %20 | %30 |") && md2.includes("| Beta | — | %40 |"), "pay tablosu");
assert.ok(md2.includes("| Gemini | 3 | %50 | %0 |"), "motor tablosu aylıkta");
assert.ok(md2.includes("| shop.com | E-ticaret | 2 | 1 | %100 |"), "site tablosu");
const g = { keywords: 4, domains: [{ domain: "alfa.com", name: "Alfa", own: true, top3: 1, top10: 3, avgPosition: 4.5, share: 0.21 }, { domain: "beta.com", name: "Beta", own: false, top3: 2, top10: 2, avgPosition: null, share: 0.4 }], behind: [{ keyword: "kahve", me: null, rival: "Beta", rivalPosition: 2 }] };
const md3 = monthlyMarkdown({ brand: "Alfa", monthly, report, layout: [{ id: "google" }], google: g });
assert.ok(md3.includes("| Alfa (siz) | 1 | 3/4 | 4,5 | %21 |") && md3.includes("| Beta | 2 | 2/4 | — | %40 |"), "google tablosu");
assert.ok(md3.includes("- kahve: Beta 2., siz ilk 10'da değil"), "rakip önde");
assert.ok(!monthlyMarkdown({ brand: "Alfa", monthly, report, layout: [{ id: "google" }], google: null }).includes("## Google"), "veri yoksa bölüm yok");
const md4 = monthlyMarkdown({ brand: "Alfa", monthly, report, layout: [{ id: "harita" }], maps: [{ keyword: "kahve", place: "Kafe", size: 3, radiusKm: 2, at: "2026-12-10T00:00:00Z", top3: 4, found: 7, points: 9, avgRank: 3.5, change: -2 }] });
assert.ok(md4.includes("| kahve | Kafe | 4/9 | 7/9 | 3,5 | -2 nokta |"), "harita tablosu");
assert.ok(!monthlyMarkdown({ brand: "Alfa", monthly, report, layout: [{ id: "harita" }], maps: [] }).includes("## Google Haritalar"), "tarama yoksa yok");
const md5 = monthlyMarkdown({ brand: "Alfa", monthly, report, layout: [{ id: "google" }], google: { ...g, change: { keywords: 3, from: "2026-11-19T00:00:00Z", domains: [{ top10: 2, avgPosition: -1.5 }, { top10: 0, avgPosition: null }] } } });
assert.ok(md5.includes("| Alfa (siz) | 1 | 3/4 | 4,5 | %21 | +2 kelime, sıra -1,5 |"), "değişim sütunu");
assert.ok(md5.includes("| Beta | 2 | 2/4 | — | %40 | aynı |") && md5.includes("19.11.2026 tarihinden beri, iki tarihte de ölçülen 3 kelimede"), "değişim notu");
assert.ok(!md3.includes("Değişim"), "değişim yoksa sütun yok");
console.log("check-monthly-md: ok");
