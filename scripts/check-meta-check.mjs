// Ücretsiz meta etiket kontrolü. Çalıştır: node --experimental-strip-types scripts/check-meta-check.mjs
import assert from "node:assert/strict";
import { checkMeta } from "../lib/meta-check.ts";

const good = `<html lang="tr"><head><title>Kadın Abiye Elbise Modelleri ve Fiyatları | Örnek</title>
<meta name="description" content="2026 abiye elbise modelleri: nişan, düğün ve mezuniyet için yüzlerce model, hızlı kargo ve kolay iade seçenekleriyle burada.">
<meta name="viewport" content="width=device-width"><link rel="canonical" href="/abiye/">
<meta property="og:title" content="a"><meta property="og:description" content="b"><meta property="og:image" content="/i.jpg">
<meta name="twitter:card" content="summary"><script type="application/ld+json">{}</script></head><body><h1>Abiye</h1></body></html>`;
const g = checkMeta(good, "https://ornek.com/abiye");
assert.equal(g.score, 100, JSON.stringify(g.items.filter((i) => i.status !== "ok")));
assert.equal(g.ogImage, "https://ornek.com/i.jpg", "göreli og:image mutlak olur");

const bad = `<html><head><title>Kısa</title><title>İki</title><meta name="robots" content="noindex,follow"><link rel="canonical" href="https://baska.com/"></head><body><h1>a</h1><h1>b</h1></body></html>`;
const b = checkMeta(bad, "https://ornek.com/");
const st = Object.fromEntries(b.items.map((i) => [i.key, i.status]));
assert.equal(st.title, "warn");
assert.equal(st["title-dup"], "warn");
assert.equal(st.desc, "bad");
assert.equal(st.robots, "bad");
assert.equal(st.canonical, "warn");
assert.equal(st.h1, "warn");
assert.equal(st.viewport, "bad");
assert.equal(st.og, "warn");
assert.ok(b.score < 40);
assert.equal(checkMeta("<html></html>", "https://x.com/").title, null);
console.log("check-meta-check: ok");
