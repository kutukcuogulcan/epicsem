import assert from "node:assert/strict";
import { findRank, gridPoints, mapDrop, mapReportRows, summarizeGrid, topRivals } from "../lib/map-grid.ts";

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
const R = (...xs) => xs.map((rank) => ({ rank }));
assert.equal(mapDrop(R(1, 2, 5), R(1, 4, 5)), 1, "ilk 3 kaybı");
assert.equal(mapDrop(R(1, 9, 12), R(1, null, null)), 2, "görünürlük kaybı");
assert.equal(mapDrop(R(4, 5), R(1, 2)), 0, "iyileşme düşüş değil");
const sc = (keyword, name, at, ranks, size = 3) => ({ keyword, place: { name }, size, radiusKm: 2, createdAt: at, cells: R(...ranks) });
const rows = mapReportRows([
  sc("kahve", "Kafe", "2026-10-25T00:00:00Z", [1, 2, 9]),
  sc("kahve", "Kafe", "2026-11-25T00:00:00Z", [1, 2, 3]),
  sc("Kahve", "Kafe", "2026-12-10T00:00:00Z", [1, 5, 9]),
  sc("tatlı", "Kafe", "2026-11-25T00:00:00Z", [1, 1, 1]),
  sc("tatlı", "Kafe", "2026-12-01T00:00:00Z", [1, 1, 1], 5),
  sc("eski", "Kafe", "2026-10-01T00:00:00Z", [1]),
], "2026-11-19T00:00:00Z");
assert.equal(rows.length, 2, "dönemde taranmayan girmez");
const kahve = rows.find((r) => r.keyword === "Kahve");
assert.equal(kahve.top3, 1);
assert.equal(kahve.change, -1, "dönem başındaki (25.10) taramaya göre: 2 → 1");
assert.equal(rows.find((r) => r.keyword === "tatlı").change, null, "farklı ızgara karşılaştırılmaz");
console.log("map-grid ok");
