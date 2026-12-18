import assert from "node:assert/strict";
import { findRank, gridPoints, summarizeGrid, topRivals } from "../lib/map-grid.ts";

const g = gridPoints(41, 29, 2, 3);
assert.equal(g.length, 9);
const center = g[4];
assert.equal(center.lat, 41);
assert.equal(center.lng, 29);
assert.ok(g[0].lat > 41 && g[0].lng < 29, "sol üst kuzeybatı");
assert.ok(Math.abs((g[1].lat - 41) * 111.32 - 2) < 0.01, "kenar 2 km");
assert.equal(gridPoints(41, 29, 2, 1).length, 1);

const r = (position, title, placeId = null) => ({ position, title, placeId, rating: null, reviews: null, address: null, lat: null, lng: null });
const res = [r(1, "Rakip Kafe", "a"), r(2, "Çınar Kahve", "b"), r(3, "Diğer", "c")];
assert.equal(findRank(res, { name: "x", placeId: "b" }), 2);
assert.equal(findRank(res, { name: "CINAR KAHVE", placeId: "zzz" }), 2);
assert.equal(findRank(res, { name: "Yok", placeId: null }), null);

const s = summarizeGrid([{ rank: 1 }, { rank: 5 }, { rank: null }]);
assert.deepEqual(s, { points: 3, found: 2, top3: 1, avgRank: 3 });

const cells = [{ top: [{ title: "Rakip Kafe" }, { title: "Çınar Kahve" }] }, { top: [{ title: "Rakip Kafe" }, { title: "Diğer" }] }];
assert.deepEqual(topRivals(cells, "Çinar kahve"), [{ title: "Rakip Kafe", top3: 2 }, { title: "Diğer", top3: 1 }]);
console.log("map-grid ok");
