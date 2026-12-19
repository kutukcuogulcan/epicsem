// Sıra takibi kelime sınırı. Çalıştır: node --experimental-strip-types scripts/check-rank-limit.mjs
import assert from "node:assert/strict";
import { rankKeywordLimit, withinCap } from "../lib/plans.ts";

assert.equal(rankKeywordLimit("starter"), 100);
assert.equal(rankKeywordLimit("pro"), 300);
assert.equal(rankKeywordLimit("agency"), 1000);
assert.equal(rankKeywordLimit("trial"), 50);
assert.equal(rankKeywordLimit("guest"), 50);
assert.equal(rankKeywordLimit("expired"), 0);
const rows = [{ id: 5, userId: 1 }, { id: 2, userId: 1 }, { id: 9, userId: 1 }, { id: 3, userId: 2 }];
assert.deepEqual(withinCap(rows, (u) => (u === 1 ? 2 : 5)).map((r) => r.id), [2, 3, 5], "kullanıcı başına en eski N");
assert.deepEqual(withinCap(rows, () => 0), []);
assert.equal(rows[0].id, 5, "girdi dizisi değişmez");
console.log("check-rank-limit: ok");
