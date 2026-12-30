// cloro cevap ayrıştırıcıları: node --experimental-strip-types scripts/check-cloro.mjs
import assert from "node:assert/strict";
import { parseCloroAnswer, parseCloroSerp } from "../lib/cloro.ts";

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
console.log("check-cloro ok");
