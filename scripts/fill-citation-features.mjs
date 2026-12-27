#!/usr/bin/env node
/** Atıf modeli örneklerinin sayfa özelliklerini doldurur — GitHub Actions cron'dan çağrılır. */
const appUrl = process.env.APP_URL || "http://localhost:3000";
const cronSecret = process.env.CRON_SECRET;
if (!cronSecret) {
  console.error("[epicsem-citation-features] CRON_SECRET is not set");
  process.exit(1);
}
const res = await fetch(`${appUrl}/api/citation-samples/features`, { method: "POST", headers: { "x-cron-secret": cronSecret } });
const data = await res.json().catch(() => ({}));
if (!res.ok) {
  console.error(`[epicsem-citation-features] failed: ${data.error ?? res.statusText}`);
  process.exit(1);
}
console.log(`[epicsem-citation-features] ${new Date().toISOString()} — ${data.done} sayfa okundu, ${data.failed} okunamadı`);
