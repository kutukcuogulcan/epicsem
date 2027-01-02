// 7 günlük deneme. Çalıştır: node --experimental-strip-types scripts/check-trial.mjs
import assert from "node:assert/strict";
import { trialPlan, limitsForPlan, agentRunsPerMonth, TRIAL_EPOCH } from "../lib/plans.ts";

const day = 864e5;
const now = TRIAL_EPOCH + 30 * day;
assert.equal(trialPlan("guest", new Date(now - 2 * day), now), "trial");
assert.equal(trialPlan("free", new Date(now - 8 * day), now), "expired");
assert.equal(trialPlan("pro", new Date(now - 400 * day), now), null, "ücretli paket denemeye girmez");
assert.equal(trialPlan("free", new Date(TRIAL_EPOCH - 100 * day), TRIAL_EPOCH + 3 * day), "trial", "eski hesap: saat özellik tarihinden başlar");
assert.equal(trialPlan("free", new Date(TRIAL_EPOCH - 100 * day), TRIAL_EPOCH + 8 * day), "expired");
assert.equal(limitsForPlan("expired").engineQueries, 0);
assert.equal(limitsForPlan("guest").engineQueries, limitsForPlan("trial").engineQueries);
assert.ok(limitsForPlan("owner").engineQueries > 1e6);
// Kelime agent'ı aylık tavanı: deneme 2, paketler 10/30/100, süresi dolan 0, sahip sınırsız.
assert.deepEqual(["guest", "trial", "starter", "pro", "agency", "expired", "free"].map(agentRunsPerMonth), [2, 2, 10, 30, 100, 0, 0]);
assert.ok(agentRunsPerMonth("owner") > 1e6);
console.log("check-trial: ok");
