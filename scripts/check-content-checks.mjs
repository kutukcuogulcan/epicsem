// Sayfa Analizi içerik kontrolleri: sabit liste, çelişki iddiası sayfadaki alıntıyla doğrulanır.
import assert from "node:assert/strict";
import { CONTENT_CHECKS, normalizeContentChecks, contentChecksPrompt } from "../lib/content-checks.ts";

const page = "Genç Hesap 12-17 yaş arası gençler içindir. Sorularınız için 0850 bize ulaşın.";
const out = normalizeContentChecks([
  { key: "meta-vs-content", ok: false, evidence: "“12-17 yaş arası”", fix: "Meta açıklamayı 12-17 yaş yapın." },
  { key: "title-vs-content", ok: false, evidence: "Sayfada olmayan uydurma cümle", fix: "x" },
  { key: "tldr", ok: true, evidence: "ilk cümle", fix: "gereksiz" },
  { key: "faq", ok: "evet" },
], page);
assert.equal(out.length, CONTENT_CHECKS.length);
const by = Object.fromEntries(out.map((c) => [c.key, c]));
assert.equal(by["meta-vs-content"].ok, false, "alıntı sayfada var → çelişki kalır");
assert.equal(by["title-vs-content"].ok, null, "alıntı sayfada yok → belirlenemedi");
assert.equal(by["title-vs-content"].fix, "");
assert.equal(by.tldr.ok, true);
assert.equal(by.tldr.fix, "", "ok iken düzeltme gösterilmez");
assert.equal(by.faq.ok, null, "geçersiz değer → null");
assert.equal(by.local.ok, null, "eksik anahtar → null");
assert.deepEqual(normalizeContentChecks("x", page), [], "alan yoksa boş");
assert.deepEqual(normalizeContentChecks([], page), []);
assert.ok(contentChecksPrompt().includes("- local:"));
console.log("ok: content-checks");
