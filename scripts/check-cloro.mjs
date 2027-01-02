// cloro cevap ayrıştırıcıları: node --experimental-strip-types scripts/check-cloro.mjs
import assert from "node:assert/strict";
import { parseCloroAnswer, parseCloroGoogle, parseCloroSerp } from "../lib/cloro.ts";
import { explainMove } from "../lib/rank-explain.ts";

const a = parseCloroAnswer({
  text: "düz", markdown: "**md**", model: "gpt-5-3",
  sources: [{ url: "https://a.com/x", label: "A" }, { url: "https://a.com/x" }, { url: "javascript:1" }],
  citationPills: [{ url: "https://b.com/" }],
  searchedPages: [{ url: "https://c.com/" }],
  searchQueries: ["arsa fiyat", ""],
});
assert.equal(a.text, "**md**");
assert.equal(a.model, "gpt-5-3");
assert.deepEqual(a.sources, ["https://a.com/x", "https://b.com/"]);
assert.deepEqual(a.retrieved, ["https://c.com/"]);
assert.deepEqual(a.queries, ["arsa fiyat"]);
assert.deepEqual(parseCloroAnswer(null), { text: "", model: "", sources: [], retrieved: [], queries: [] });

const s = parseCloroSerp({
  organicResults: [{ position: 1, link: "https://www.novaarsa.com/arsa" }, { position: 0, link: "https://x.com" }],
  aioverview: { text: "Özet", sources: [{ url: "https://www.rakip.com.tr/a", label: "Rakip" }, { url: "https://www.rakip.com.tr/a" }] },
});
assert.equal(s.hasAio, true);
assert.equal(s.aioText, "Özet");
assert.deepEqual(s.refs, [{ domain: "rakip.com.tr", url: "https://www.rakip.com.tr/a", title: "Rakip" }]);
assert.deepEqual(s.organic, [{ rank: 1, domain: "novaarsa.com", url: "https://www.novaarsa.com/arsa" }]);
assert.equal(parseCloroSerp({ organicResults: [] }).hasAio, false);
// Sıra takibi / SERP analizi: SerpApi biçimi; AI Özeti istenmediyse bilinmiyor (null).
const raw = { organicResults: [{ position: 2, title: "Arsa", link: "https://www.novaarsa.com/a", snippet: "s" }, { position: 0, link: "https://x.com" }], peopleAlsoAsk: [{ question: "Arsa nedir?" }, {}], relatedSearches: [{ query: "imarlı arsa" }] };
const g = parseCloroGoogle(raw, false);
assert.deepEqual(g.results, [{ position: 2, title: "Arsa", link: "https://www.novaarsa.com/a", domain: "novaarsa.com", snippet: "s" }]);
assert.equal(g.aiOverview, null);
assert.deepEqual([g.peopleAlsoAsk, g.relatedSearches], [["Arsa nedir?"], ["imarlı arsa"]]);
assert.equal(parseCloroGoogle({ ...raw, aioverview: { text: "x" } }, true).aiOverview, true);
assert.equal(parseCloroGoogle(raw, true).aiOverview, false);
// Önceki kontrol SerpApi'den (ai: true), yeni kontrol cloro'dan (ai: null): "AI Overview'ı bıraktı" denmez.
const snap = (ai) => ({ top: [{ p: 1, d: "a.com", u: "https://a.com", t: "" }], ai, paa: [] });
assert.ok(!explainMove("nova.com", 3, 3, snap(true), snap(null)).lines.some((l) => l.includes("AI Overview")));
assert.ok(explainMove("nova.com", 3, 3, snap(true), snap(false)).lines.some((l) => l.includes("bıraktı")));
console.log("check-cloro ok");
