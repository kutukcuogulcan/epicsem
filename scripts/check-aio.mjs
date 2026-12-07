// Google AI Overviews ayrıştırma ve analiz. Çalıştır: node --experimental-strip-types scripts/check-aio.mjs
import assert from "node:assert/strict";
import { parseSerp, analyzeSerp, summarizeAio, serpRequest, aioActionItem } from "../lib/aio.ts";

assert.equal(serpRequest("aidatsız kart")[0].location_code, 2792);
assert.equal(serpRequest("x")[0].load_async_ai_overview, true);

const result = { items: [
  { type: "ai_overview", items: [
    { type: "ai_overview_element", title: "Aidatsız kartlar", text: "Alfa'nın aidatsız kartı ve Beta öne çıkıyor.", references: [{ type: "ai_overview_reference", domain: "www.liste.com", url: "https://www.liste.com/a", title: "Liste" }] },
  ], references: [{ domain: "beta.com", url: "https://beta.com/k", source: "Beta" }, { domain: "alfa.com.tr", url: "https://alfa.com.tr/kart", title: "Alfa" }] },
  { type: "organic", rank_group: 1, domain: "beta.com", url: "https://beta.com/k" },
  { type: "organic", rank_group: 3, domain: "www.alfa.com.tr", url: "https://www.alfa.com.tr/kart" },
] };
const p = parseSerp(result);
assert.equal(p.hasAio, true);
assert.deepEqual(p.refs.map((r) => r.domain), ["beta.com", "alfa.com.tr", "liste.com"]);
const a = analyzeSerp("aidatsız kart", p, { names: ["Alfa"], domain: "alfa.com.tr" }, [{ name: "Beta", domain: "beta.com" }]);
assert.equal(a.mentioned, true, "Alfa'nın → anılıyor");
assert.equal(a.ownRef, 2);
assert.deepEqual(a.rivalRefs, ["beta.com"]);
assert.equal(a.ownRank, 3, "www'li organik sonuç da sayılır");

const none = analyzeSerp("x", parseSerp({ items: [{ type: "organic", rank_group: 5, domain: "z.com" }] }), { names: ["Alfa"], domain: "alfa.com.tr" }, []);
assert.deepEqual([none.hasAio, none.mentioned, none.ownRef, none.ownRank], [false, false, null, null]);
assert.equal(parseSerp(null).hasAio, false);

const s = summarizeAio([a, none]);
assert.equal(s.aioShare, 0.5);
assert.equal(s.citedShare, 1);
assert.equal(s.topSources[0].count, 1);
// Yapılacak iş: kaynaksan iş yok; rakip kaynak, sen değilsen yüksek etki ve kendi sayfan hedeflenir.
assert.equal(aioActionItem(a), null);
assert.equal(a.ownUrl, "https://www.alfa.com.tr/kart");
const lost = analyzeSerp("aidatsız kart", p, { names: ["Gama"], domain: "www.alfa.com.tr" }, [{ name: "Beta", domain: "beta.com" }]);
assert.equal(aioActionItem({ ...lost, ownRef: null }).impact, "yüksek");
assert.match(aioActionItem({ ...lost, ownRef: null }).title, /alfa\.com\.tr\/kart sayfasının başına/);
assert.equal(aioActionItem({ ...lost, ownRef: null, rivalRefs: [], ownRank: 15 }), null, "ilk 10'da değil, rakip yok → iş yok");
assert.equal(aioActionItem({ ...lost, ownRef: null, rivalRefs: [] }).impact, "orta");
assert.equal(aioActionItem(none), null);
console.log("check-aio: ok");
