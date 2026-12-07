// Fiyat sayfası verisi. Çalıştır: node --experimental-strip-types scripts/check-pricing.mjs
import assert from "node:assert/strict";
import { money, yearly, PLANS, COMPARE, PRICES } from "../lib/pricing.ts";

assert.equal(money(1490, "tr"), "1.490 TL");
assert.equal(money(2490, "en"), "$2,490");
assert.deepEqual(yearly(49), { total: 490, perMonth: 40 }, "2 ay bedava, aylık karşılığı aşağı yuvarlı");
for (const lang of ["tr", "en"]) {
  assert.deepEqual(PLANS[lang].map((p) => p.key), ["starter", "pro", "agency"]);
  for (const row of COMPARE[lang]) assert.equal(row.length, 4, row[0]);
}
assert.ok(PRICES.starter.tr < PRICES.pro.tr && PRICES.pro.en < PRICES.agency.en);
console.log("check-pricing: ok");
