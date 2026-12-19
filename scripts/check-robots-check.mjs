// robots.txt / AI botu kontrolü. Çalıştır: node --experimental-strip-types scripts/check-robots-check.mjs
import assert from "node:assert/strict";
import { checkRobots } from "../lib/robots-check.ts";
import { parseRobotsTxt, isBotAllowed } from "../lib/robots.ts";

const none = checkRobots(null);
assert.equal(none.found, false);
assert.ok(none.bots.every((b) => b.allowed), "robots.txt yoksa hepsi izinli");

const r = checkRobots("User-agent: GPTBot\nDisallow: /\n\nUser-agent: OAI-SearchBot\nUser-agent: PerplexityBot\nDisallow: /\n\nUser-agent: *\nDisallow: /admin\nSitemap: https://x.com/sitemap.xml");
assert.deepEqual(r.blockedTraining, ["GPTBot"]);
assert.deepEqual(r.blockedAnswer.sort(), ["OAI-SearchBot", "PerplexityBot"]);
assert.deepEqual(r.sitemaps, ["https://x.com/sitemap.xml"]);
assert.match(r.fix, /User-agent: OAI-SearchBot\nAllow: \//);
assert.ok(r.bots.find((b) => b.userAgent === "ClaudeBot").allowed, "yalnız /admin kapalı, kök açık");
assert.ok(!checkRobots("User-agent: *\nDisallow: /admin", "/admin/x").bots.find((b) => b.userAgent === "ClaudeBot").allowed, "yol bazlı");

// Önerilen düzeltme gerçekten açıyor mu: herkes kapalıyken bot adıyla Allow.
const all = checkRobots("User-agent: *\nDisallow: /");
assert.ok(all.blockedAnswer.includes("OAI-SearchBot"));
const fixed = parseRobotsTxt(`User-agent: *\nDisallow: /\n\n${all.fix}`);
assert.ok(isBotAllowed(fixed, "OAI-SearchBot") && isBotAllowed(fixed, "Googlebot"));
assert.equal(checkRobots(`User-agent: *\nDisallow: /\n\n${all.fix}`).blockedAnswer.length, 0);
console.log("check-robots-check: ok");
