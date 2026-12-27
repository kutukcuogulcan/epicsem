#!/usr/bin/env node
/** Atıf modeli günlük örnek toplama — GitHub Actions cron'dan günde bir çağrılır. */
const appUrl = process.env.APP_URL || "http://localhost:3000";
const cronSecret = process.env.CRON_SECRET;
if (!cronSecret) {
  console.error("[epicsem-citation-collect] CRON_SECRET is not set");
  process.exit(1);
}
const res = await fetch(`${appUrl}/api/citation-samples/collect`, { method: "POST", headers: { "x-cron-secret": cronSecret }, signal: AbortSignal.timeout(600_000) });
const data = await res.json().catch(() => ({}));
if (!res.ok) {
  console.error(`[epicsem-citation-collect] failed: ${data.error ?? res.statusText}`);
  process.exit(1);
}
console.log(`[epicsem-citation-collect] ${new Date().toISOString()} — ${data.questions} soru, ${data.samples} örnek, ${data.failed} hata`);
