// Sahip hesabı muafiyeti. Çalıştır: node --experimental-strip-types scripts/check-rate-limit.mjs
import assert from "node:assert/strict";
import { rateLimit, exemptFromRateLimit } from "../lib/rate-limit.ts";

assert.ok(rateLimit("t:7", 1, 60_000).allowed);
assert.ok(!rateLimit("t:7", 1, 60_000).allowed, "sınır işler");
exemptFromRateLimit(7);
assert.ok(rateLimit("t:7", 1, 60_000).allowed, "sahip muaf");
assert.ok(rateLimit("x:7", 1, 60_000).allowed && rateLimit("x:7", 1, 60_000).allowed);
assert.ok(rateLimit("y:1.2.3.4:7", 1, 60_000).allowed && !rateLimit("y:1.2.3.4:7", 1, 60_000).allowed, "üç parçalı anahtar muaf değil");
assert.ok(rateLimit("z:8", 1, 60_000).allowed && !rateLimit("z:8", 1, 60_000).allowed, "başka kullanıcı muaf değil");
console.log("check-rate-limit: ok");
