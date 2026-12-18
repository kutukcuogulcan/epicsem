import assert from "node:assert/strict";
import { brandSplit, brandTermFromSite, cannibalization, quickWins, totals } from "../lib/gsc-insights.ts";

const q = (k, clicks, impressions, position) => ({ keys: [k], clicks, impressions, position });
const t = totals([q("a", 10, 100, 2), q("b", 0, 300, 10)]);
assert.equal(t.clicks, 10);
assert.equal(t.impressions, 400);
assert.equal(t.position, 8); // (2*100 + 10*300) / 400
assert.equal(totals([]).ctr, 0);

const w = quickWins([q("ilk3", 50, 900, 2.1), q("firsat", 3, 500, 7.4), q("az", 0, 10, 8), q("uzak", 0, 999, 35), q("firsat2", 1, 800, 12)]);
assert.deepEqual(w.map((x) => x.query), ["firsat2", "firsat"]);

const qp = (k, p, impressions) => ({ keys: [k, p], clicks: 0, impressions, position: 9 });
const c = cannibalization([qp("ayakkabi", "/a", 60), qp("ayakkabi", "/b", 40), qp("ayakkabi", "/c", 5), qp("tek", "/a", 100), qp("tek", "/b", 10), qp("kucuk", "/a", 10), qp("kucuk", "/b", 10)]);
assert.equal(c.length, 1);
assert.equal(c[0].query, "ayakkabi");
assert.deepEqual(c[0].pages.map((p) => p.page), ["/a", "/b"]);

assert.equal(brandTermFromSite("sc-domain:örnek-site.com.tr"), "orneksite");
assert.equal(brandTermFromSite("https://www.Işık.com/"), "isik");
const b = brandSplit([q("Örnek Site fiyat", 5, 50, 1), q("orneksite giriş", 5, 50, 1), q("spor ayakkabı", 1, 100, 9)], ["orneksite"]);
assert.equal(b.brand.clicks, 10);
assert.equal(b.nonBrand.impressions, 100);
console.log("gsc-insights ok");
