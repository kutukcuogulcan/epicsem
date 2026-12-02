// Sayfa bazında işler. Çalıştır: node --experimental-strip-types scripts/check-page-actions.mjs
import assert from "node:assert/strict";
import { ownPagesFromRuns, pageIssues, pageActionItems } from "../lib/page-actions.ts";

const runs = [
  { retrieved: ["https://www.a.com/kart?utm_source=x", "https://b.com/x"], citations: [{ url: "https://a.com/kart" }] },
  { retrieved: ["https://a.com/kart/", "https://a.com/sss"], citations: [] },
];
assert.deepEqual(ownPagesFromRuns(runs, "a.com"), [{ url: "https://a.com/kart", count: 2 }, { url: "https://a.com/sss", count: 1 }], "kendi sayfaları, cevap başına bir kez");

const body = "<p>" + "kelime ".repeat(200) + "</p>";
const ids = (h) => pageIssues(h).map((i) => i.id);
assert.deepEqual(ids("<html><body><div id=app></div></body></html>"), ["js_only"]);
assert.deepEqual(ids(`<html><head><meta name="description" content="x"></head><body><h1>K</h1><h2>Sıkça Sorulan Sorular</h2>${body}<table><tr><td>a</td></tr><tr><td>b</td></tr></table></body></html>`), ["faq_schema", "table_th"]);
assert.deepEqual(ids(`<html><head><meta name="description" content="x"><script type="application/ld+json">{"@type":"FAQPage"}</script></head><body><h1>K</h1><h2>Sıkça Sorulan Sorular</h2>${body}</body></html>`), [], "şema varsa iş yok");
assert.deepEqual(ids(`<html><body>${body}</body></html>`), ["meta_description", "h1"]);
assert.equal(pageActionItems("https://a.com/kart", 3, pageIssues(`<html><body>${body}</body></html>`))[0].key, "sayfa /kart meta_description");
console.log("check-page-actions: ok");
