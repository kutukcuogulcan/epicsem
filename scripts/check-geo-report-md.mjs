// Rapor Markdown. Çalıştır: node --experimental-strip-types scripts/check-geo-report-md.mjs
import assert from "node:assert/strict";
import { reportMarkdown } from "../lib/geo-report-md.ts";

const report = { answers: 6, engines: ["openai", "google"], questions: 3, visibility: 0.5, winRate: 1 / 6, confidence: { margin: 20 }, brands: [{ name: "Alfa", own: true, visibility: 0.5, firsts: 1 }, { name: "Beta", own: false, visibility: 0.8, firsts: 4 }], topics: [], lost: [{ question: "En iyi kart?", lost: 2, total: 2 }], wonQuestions: [], gapSources: [{ domain: "liste.com", count: 2 }], ownCitedIn: 0, sourcedAnswers: 0 };
const md = reportMarkdown({ brand: "Alfa", createdAt: "2026-12-01T00:00:00Z", report, summary: { headline: "H", cause: null, urgentAction: null, actions: [{ action: "Yaz", why: "w", impact: "yüksek", effort: "orta" }], articles: [{ title: "Başlık", keyword: "k", topic: "t", questions: ["En iyi kart?"] }] }, siteItems: [{ title: "/x sayfası: şema", why: "w", impact: "orta" }] });
for (const s of ["# Alfa: AI görünürlük raporu", "**Görünürlük:** %50 (±20 puan)", "| Beta | %80 | 4 |", "### Yazılacak yazılar", "- **Başlık**", "/x sayfası: şema", "- En iyi kart? — 2/2 motorda", "- liste.com (2 cevap)"]) assert.ok(md.includes(s), s);
assert.ok(!md.includes("Kendi siten kaynak"), "kaynak yoksa satır yok");
assert.ok(!md.includes("Google AI özeti"), "ölçüm yoksa bölüm yok");
const md2 = reportMarkdown({ brand: "Alfa", createdAt: "2026-12-01T00:00:00Z", report, aio: { summary: { keywords: 2, aioShare: 0.5, citedShare: 0, topSources: [] }, rows: [{ keyword: "kart", hasAio: true, ownRef: null, ownRank: 4, rivalRefs: ["beta.com"] }] } });
assert.ok(md2.includes("| kart | var | değilsin | beta.com | 4 |"));
console.log("check-geo-report-md: ok");
