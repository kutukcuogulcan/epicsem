import assert from "node:assert/strict";
import { compareChange, compareCompetitors, discoverRivals, positionOf } from "../lib/competitor-compare.ts";

const s = (...ds) => ({ top: ds.map((d, i) => ({ p: i + 1, d, u: `https://${d}/`, t: d })), ai: false, paa: [] });
const rows = [
  { keyword: "a", serp: s("rakip.com", "www.biz.com", "wiki.org", "diger.com") },
  { keyword: "b", serp: s("biz.com", "wiki.org", "blog.rakip.com") },
  { keyword: "c", serp: s("wiki.org", "rakip.com", "diger.com") },
];
assert.equal(positionOf(rows[0].serp, "https://www.biz.com/"), 2);
assert.equal(positionOf(rows[1].serp, "rakip.com"), 3);
assert.equal(positionOf(rows[2].serp, "biz.com"), null);

const r = compareCompetitors(rows, { name: "Biz", domain: "biz.com" }, [{ name: "Rakip", domain: "rakip.com" }, { name: "Biz tekrar", domain: "www.biz.com" }]);
assert.equal(r.domains.length, 2);
const [biz, rakip] = r.domains;
assert.equal(biz.top10, 2);
assert.equal(biz.top3, 2);
assert.equal(biz.avgPosition, 1.5);
assert.equal(rakip.top10, 3);
assert.ok(rakip.share > biz.share);
assert.deepEqual(r.behind.map((x) => x.keyword), ["a", "c"]);
assert.equal(r.behind[1].me, null);

const d = discoverRivals(rows, ["biz.com", "rakip.com"]);
assert.deepEqual(d.map((x) => x.domain), ["wiki.org", "diger.com"]);
assert.equal(d[0].best, 1);
const at = (r, t) => ({ ...r, at: t });
const base = [at({ keyword: "a", serp: s("rakip.com", "wiki.org", "x.com", "y.com", "biz.com") }, "2026-11-01"), at({ keyword: "b", serp: s("biz.com") }, "2026-11-01"), at({ keyword: "eski", serp: s("biz.com") }, "2026-11-01")];
const latest = [at(rows[0], "2026-12-15"), at(rows[1], "2026-12-15"), at({ keyword: "yeni", serp: s("biz.com") }, "2026-12-15")];
const ch = compareChange(latest, base, { name: "Biz", domain: "biz.com" }, [{ name: "Rakip", domain: "rakip.com" }]);
assert.equal(ch.keywords, 2, "yalnızca ortak kelimeler (a, b)");
assert.equal(ch.from, "2026-11-01");
assert.deepEqual(ch.domains[0], { domain: "biz.com", top3: 1, top10: 0, avgPosition: -1.5 }, "a: 5→2, b: 1→1");
assert.deepEqual(ch.domains[1], { domain: "rakip.com", top3: 1, top10: 1, avgPosition: 1 }, "a: 1→1, b: yok→3 (ort. 1→2)");
assert.equal(compareChange(latest, [], { name: "Biz", domain: "biz.com" }, []), null);
assert.equal(compareChange([at(rows[1], "2026-11-01")], [at(rows[1], "2026-11-01")], { name: "Biz", domain: "biz.com" }, []), null, "aynı ölçüm değişim değil");
console.log("competitor-compare ok");
