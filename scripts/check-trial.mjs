// 7 günlük deneme. Çalıştır: node --experimental-strip-types scripts/check-trial.mjs
import assert from "node:assert/strict";
import { trialPlan, limitsForPlan, agentRunsPerMonth, rankKeywordLimit, monitorPageLimit, competitorLimit, mapSearchesPerMonth, TRIAL_EPOCH } from "../lib/plans.ts";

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
// Fiyatlandırma (2.1.2027): deneme / Başlangıç / Pro / Ajans.
const tiers = ["trial", "starter", "pro", "agency"];
assert.deepEqual(tiers.map(agentRunsPerMonth), [2, 3, 10, 30], "kelime agent'ı (gizli)");
assert.deepEqual([agentRunsPerMonth("expired"), agentRunsPerMonth("free"), agentRunsPerMonth("guest")], [0, 0, 0]);
assert.deepEqual(tiers.map(rankKeywordLimit), [20, 100, 300, 600]);
assert.deepEqual(tiers.map(monitorPageLimit), [3, 5, 20, 100]);
assert.deepEqual(tiers.map(competitorLimit), [3, 3, 5, 10]);
assert.deepEqual(tiers.map(mapSearchesPerMonth), [9, 40, 120, 300], "harita araması / ay");
assert.equal(mapSearchesPerMonth("expired"), 0);
assert.deepEqual(tiers.map((t) => [limitsForPlan(t).contentGenerations, limitsForPlan(t).pageAnalyses, limitsForPlan(t).metaGenerations]), [[1, 3, 5], [5, 10, 20], [30, 50, 100], [100, 150, 300]]);
assert.ok(agentRunsPerMonth("owner") > 1e6);
console.log("check-trial: ok");
