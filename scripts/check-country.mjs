// node --experimental-strip-types scripts/check-country.mjs
import assert from "node:assert/strict";
import { register } from "node:module";
const root = new URL("../", import.meta.url).href;
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, next) {
  if (s.startsWith("@/")) s = ${JSON.stringify(root)} + s.slice(2);
  if ((s.startsWith(".") || s.startsWith("file:")) && !/[.][a-z]+$/.test(s)) { try { return await next(s + ".ts", c); } catch {} }
  return next(s, c);
}`));
const { countryOf } = await import("../lib/country.ts");

assert.equal(countryOf("Türkiye").iso, "TR");
assert.equal(countryOf("TÜRKİYE").iso, "TR");
assert.equal(countryOf("Almanya").location, 2276);
assert.equal(countryOf("germany").language, "de");
assert.equal(countryOf("GB").iso, "GB");
assert.equal(countryOf("İngiltere").iso, "GB");
assert.equal(countryOf("").iso, "TR");
assert.equal(countryOf("Mars").iso, "TR");
console.log("check-country: ok");
assert.equal(countryOf("Amerika Birleşik Devletleri").location, 2840);
assert.equal(countryOf("Japonya").language, "ja");
assert.equal(countryOf("tr").location, 2792);
console.log("check-country 2: ok");
