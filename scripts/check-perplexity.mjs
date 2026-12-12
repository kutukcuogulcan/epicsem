// Perplexity Agent API cevabını okuma. Çalıştır: node --experimental-strip-types scripts/check-perplexity.mjs
import assert from "node:assert/strict";
import { register } from "node:module";
const root = new URL("../", import.meta.url).href;
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, next) {
  if (s.startsWith("@/")) s = ${JSON.stringify(root)} + s.slice(2);
  if ((s.startsWith(".") || s.startsWith("file:")) && !/[.][a-z]+$/.test(s)) { try { return await next(s + ".ts", c); } catch {} }
  return next(s, c);
}`));
const { parsePerplexityAgent } = await import("../lib/geo-providers.ts");

const r = parsePerplexityAgent({
  output: [
    { type: "search_results", queries: ["en iyi kedi maması", "en iyi kedi maması"], results: [{ url: "https://a.com/x" }, { url: "https://b.com/y" }] },
    { type: "message", content: [{ type: "output_text", text: "Cevap ", annotations: [{ url: "https://a.com/x" }, { url: "javascript:x" }] }, { type: "output_text", text: "devamı" }] },
  ],
});
assert.equal(r.text, "Cevap devamı");
assert.deepEqual(r.sources, ["https://a.com/x", "https://b.com/y"], "tekrarsız, yalnız http(s)");
assert.deepEqual(r.queries, ["en iyi kedi maması"]);
assert.deepEqual(parsePerplexityAgent({}), { text: "", sources: [], queries: [] });
console.log("check-perplexity: ok");
