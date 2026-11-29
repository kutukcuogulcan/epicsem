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
{
  const { inProject } = await import("../lib/on-site.ts");
  assert.ok(inProject({ url: "https://rakip.com/sayfa", projectDomain: "www.ben.com" }, "ben.com"), "projeye eklenen rakip sayfası listede");
  assert.ok(!inProject({ url: "https://rakip.com/sayfa", projectDomain: "baska.com" }, "ben.com"), "başka projeninki değil");
  assert.ok(inProject({ url: "https://ben.com/a", projectDomain: null }, "ben.com"), "eski kayıt: siteye göre");
  console.log("check-on-site (inProject): ok");
}
