// Kendi sayfa alıntıları ve sorun durumu. Çalıştır: node --experimental-strip-types scripts/check-own-citations.mjs
import assert from "node:assert/strict";
import { normalizeUrl, ownPageCitations } from "../lib/own-citations.ts";
import { issueView, issueFixPrompt } from "../lib/issue-state.ts";

const now = Date.parse("2026-12-10T12:00:00Z");
const d = (days) => new Date(now - days * 864e5).toISOString();
const own = (u) => ({ url: u, isOwnDomain: true });

assert.equal(normalizeUrl("https://www.a.com/x/?q=1#h"), "a.com/x");
assert.equal(normalizeUrl("https://a.com"), "a.com/");

const rows = [
  { createdAt: d(5), demo: false, runs: [
    { engine: "anthropic", citations: [own("https://a.com/x"), own("https://www.a.com/x/"), { url: "https://b.com", isOwnDomain: false }] },
    { engine: "google", citations: [own("https://a.com/x")] },
  ] },
  { createdAt: d(40), demo: false, runs: [1, 2, 3, 4].map(() => ({ engine: "google", citations: [own("https://a.com/y")] })) },
  { createdAt: d(45), demo: false, runs: [{ engine: "google", citations: [own("https://a.com/x")] }] },
  { createdAt: d(2), demo: true, runs: [{ engine: "openai", citations: [own("https://a.com/demo")] }] },
  { createdAt: d(90), demo: false, runs: [{ engine: "google", citations: [own("https://a.com/old")] }] },
];
const r = ownPageCitations(rows, now);
assert.equal(r.answers30, 2);
const x = r.pages.find((p) => p.url === "a.com/x");
assert.deepEqual([x.last30, x.prev30, x.change, x.losing], [2, 1, 1, false]); // aynı cevapta iki kez = 1
assert.deepEqual(x.engines, ["anthropic", "google"]);
const y = r.pages.find((p) => p.url === "a.com/y");
assert.deepEqual([y.last30, y.prev30, y.losing], [0, 4, true]);
assert.ok(!r.pages.some((p) => p.url === "a.com/demo" || p.url === "a.com/old"));
assert.equal(r.pages[0].url, "a.com/x");
// Sadece demo varsa demo sayılır
assert.equal(ownPageCitations([rows[3]], now).pages.length, 1);

const crawl = "2026-12-10T10:00:00Z";
assert.equal(issueView(undefined, crawl, now), "open");
assert.equal(issueView({ code: "c", status: "paused", until: "2026-12-20T00:00:00Z", markedAt: crawl }, crawl, now), "paused");
assert.equal(issueView({ code: "c", status: "paused", until: "2026-12-01T00:00:00Z", markedAt: crawl }, crawl, now), "open");
assert.equal(issueView({ code: "c", status: "resolved", until: null, markedAt: "2026-12-10T11:00:00Z" }, crawl, now), "resolved");
assert.equal(issueView({ code: "c", status: "resolved", until: null, markedAt: "2026-12-09T00:00:00Z" }, crawl, now), "reopened");

const p = issueFixPrompt({ site: "a.com", label: "Eksik H1", what: "H1 yok", steps: ["Ekle"], pages: Array.from({ length: 52 }, (_, i) => ({ url: `https://a.com/${i}`, note: i === 0 ? "boş" : null })) });
assert.ok(p.includes("Eksik H1 (52 sayfa)") && p.includes("https://a.com/0 — boş") && p.includes("+2 sayfa daha") && !p.includes("https://a.com/50"));
console.log("ok: own-citations + issue-state");
