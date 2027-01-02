// Kullanım kılavuzu verisi: node --experimental-strip-types scripts/check-help-guides.mjs
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { HELP_COLLECTIONS, HELP_GUIDES } from "../lib/help-guides.ts";

assert.ok(HELP_GUIDES.length >= 15, "kılavuz sayısı");
assert.equal(new Set(HELP_GUIDES.map((g) => g.slug)).size, HELP_GUIDES.length, "slug tekrar ediyor");
// Önceki/sonraki bağlantıları menü sırasını izlesin: koleksiyonlar sırayla, karışmadan.
const order = HELP_GUIDES.map((g) => HELP_COLLECTIONS.indexOf(g.collection));
assert.ok(order.every((x, i) => x >= 0 && (i === 0 || x >= order[i - 1])), "koleksiyon sırası");
for (const g of HELP_GUIDES) {
  const route = g.href.split(/[?#]/)[0];
  assert.ok(existsSync(`app${route}/page.tsx`), `${g.slug}: ${route} sayfası yok`);
  assert.ok(existsSync(`public/yardim/${g.slug}.jpg`), `${g.slug}: ekran görüntüsü yok`);
  assert.ok(g.blurb.length <= 160, `${g.slug}: blurb uzun`);
  assert.ok(g.overview.length && g.sections.length && g.faq.length, `${g.slug}: eksik bölüm`);
  const text = JSON.stringify(g);
  // Claude ve Perplexity ölçülmüyor (bot adları hariç).
  assert.ok(!/Claude|Perplexity/.test(text.replace(/ClaudeBot|Claude-\w+|PerplexityBot|Perplexity-\w+/g, "")), `${g.slug}: Claude/Perplexity ölçülüyor gibi`);
  for (const s of [...g.overview, ...g.sections.flatMap((x) => [...(x.steps ?? []), ...(x.bullets ?? [])]), g.tip ?? "", g.warn ?? ""]) assert.equal((s.match(/\*\*/g) ?? []).length % 2, 0, `${g.slug}: kapanmamış ** → ${s}`);
}
console.log("check-help-guides ok", HELP_GUIDES.length);
