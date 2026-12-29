// Öneri motoru SEO kaynakları. Çalıştır: node --experimental-strip-types scripts/check-seo-actions.mjs
import assert from "node:assert/strict";
import { siteCrawlActions, rankActions, rankKey } from "../lib/seo-actions.ts";

const rows = [
  { url: "https://a.com/", issues: ["missing-title", "low-text-ratio"] },
  { url: "https://a.com/x", issues: ["missing-title", "orphan-page"] },
  { url: "https://a.com/y?p=1", issues: ["missing-title", "noindex-tag"] },
  { url: "https://a.com/z", issues: ["missing-title"] },
];
const s = siteCrawlActions({ rows });
const t = s.find((x) => x.key === "site missing-title");
assert.equal(t.title.endsWith(": 4 sayfa"), true, "aynı sorun tek iş, sayfa sayısıyla");
assert.match(t.why, /Sayfalar: \/, \/x, \/y\?p=1 ve 1 sayfa daha/, "ilk 3 örnek adres");
assert.equal(t.impact, "yüksek", "hata düzeyi yüksek etki");
assert.ok(s.some((x) => x.key === "site noindex-tag"), "bildirim olsa da noindex iş olur");
assert.ok(!s.some((x) => x.key === "site low-text-ratio"), "sıradan bildirim iş olmaz");
assert.ok(s.find((x) => x.key === "site orphan-page").why.includes("Nasıl düzeltilir:"), "adımlar ISSUE_INFO'dan");

const kws = [3, 4, 9, 12, 20, 21, null].map((p, i) => ({ gl: "tr", keyword: `k${i}`, lastPosition: p, lastUrl: p ? `https://a.com/s${i}` : null }));
const r = rankActions(kws);
assert.deepEqual(r.map((x) => x.key), ["sira tr k1", "sira tr k2", "sira tr k3", "sira tr k4"], "yalnız 4–20, en yakından");
assert.deepEqual(r.map((x) => x.impact), ["yüksek", "yüksek", "orta", "orta"], "ilk sayfa yüksek, ikinci sayfa orta");
assert.match(r[0].title, /"k1" kelimesinde 4\. sıradasın: \/s1 güçlendir/);
assert.equal(rankKey({ gl: "tr", keyword: "x" }), "sira tr x");
console.log("check-seo-actions: ok");
