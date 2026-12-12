// E-E-A-T: ana sayfa makale sayılmaz. Çalıştır: node --experimental-strip-types scripts/check-eeat.mjs
import assert from "node:assert/strict";
import { register } from "node:module";
import * as cheerio from "cheerio";
const root = new URL("../", import.meta.url).href;
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, next) {
  if (s.startsWith("@/")) s = ${JSON.stringify(root)} + s.slice(2);
  if ((s.startsWith(".") || s.startsWith("file:")) && !/[.][a-z]+$/.test(s)) { try { return await next(s + ".ts", c); } catch {} }
  return next(s, c);
}`));
const { auditEeat } = await import("../lib/audit-extra.ts");
const $ = cheerio.load("<main><p>uzun metin</p></main>");
const titles = (r) => r.issues.map((i) => i.title);
assert.ok(titles(auditEeat($, [], 3000, 0)).includes("No author shown"), "uzun iç sayfa makale sayılır");
assert.ok(!titles(auditEeat($, [], 3000, 0, true)).includes("No author shown"), "ana sayfa makale sayılmaz");
assert.ok(titles(auditEeat($, [{ "@type": "BlogPosting" }], 300, 0, true)).includes("No author shown"), "Article şemalı ana sayfa yine makale");
console.log("check-eeat: ok");
