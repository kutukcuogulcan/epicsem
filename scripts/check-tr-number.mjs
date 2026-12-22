// Türkçe yüzde eki. Çalıştır: node --experimental-strip-types scripts/check-tr-number.mjs
import assert from "node:assert/strict";
import { pctIn } from "../lib/tr-number.ts";

const want = { 0: "%0'ında", 1: "%1'inde", 2: "%2'sinde", 3: "%3'ünde", 6: "%6'sında", 9: "%9'unda", 10: "%10'unda", 20: "%20'sinde", 22: "%22'sinde", 40: "%40'ında", 57: "%57'sinde", 60: "%60'ında", 70: "%70'inde", 89: "%89'unda", 90: "%90'ında", 100: "%100'ünde" };
for (const [n, s] of Object.entries(want)) assert.equal(pctIn(Number(n)), s, n);
assert.equal(pctIn(21.6), "%22'sinde", "yuvarlanır");
console.log("check-tr-number: ok");
