// Proje kapsamı: adres projenin sitesine mi ait. Çalıştır: node --experimental-strip-types scripts/check-on-site.mjs
import assert from "node:assert/strict";
import { onSite } from "../lib/on-site.ts";
assert.ok(onSite("https://www.purina.com.tr/kedi", "purina.com.tr"));
assert.ok(onSite("https://vetcenter.purina.com.tr/", "www.purina.com.tr"), "alt alan adı");
assert.ok(!onSite("https://garantibbva.com.tr/", "purina.com.tr"));
assert.ok(!onSite("https://notpurina.com.tr/", "purina.com.tr"), "benzer ad başka site");
assert.ok(onSite("purina.com.tr/kedi", "https://purina.com.tr/"), "şemasız adres");
assert.ok(onSite("https://x.com", null), "proje yoksa hepsi");
console.log("check-on-site: ok");
