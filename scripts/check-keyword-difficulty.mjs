// Kelime zorluğu hesapları + KD kodunun SerpApi'ye dokunmadığı: node --experimental-strip-types scripts/check-keyword-difficulty.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { kdBand, keywordDifficulty, serpDifficulty } from "../lib/keyword-difficulty.ts";

// Kelimeden: 20 + kelime sayısı + niyet + reklam rekabeti
assert.equal(keywordDifficulty("imarlı arsa", "informational"), 40);
assert.equal(keywordDifficulty("imarlı arsa nasıl alınır", "question"), 10);
assert.equal(keywordDifficulty("arsa", "commercial", "HIGH"), 85);
assert.equal(keywordDifficulty("a b c d e f", "question"), 10);
assert.equal(keywordDifficulty("arsa fiyatları", "commercial", "HIGH"), 75);
assert.deepEqual([kdBand(29), kdBand(30), kdBand(59), kdBand(60)], ["Kolay", "Orta", "Orta", "Zor"]);

// İlk 10'dan: (ilk 3 × 2 + 4–10) ÷ 13 → örnek 46
const top = [80, 70, 68, 45, 30, 25, 20, 15, 12, 10].map((_, i) => ({ p: i + 1, d: `s${i + 1}.com` }));
const dr = Object.fromEntries([80, 70, 68, 45, 30, 25, 20, 15, 12, 10].map((v, i) => [`s${i + 1}.com`, v]));
assert.equal(serpDifficulty(top, dr), 46);
// DR'ı bilinmeyen atlanır; 5'ten az bilinen varsa null
assert.equal(serpDifficulty(top, { "s1.com": 80, "s2.com": 70, "s3.com": 68, "s4.com": 45 }), null);
assert.equal(serpDifficulty(top, { ...dr, "s10.com": null }), Math.round((436 + 147) / 12));

// KD hiçbir yoldan SerpApi çağırmamalı (kullanıcı kararı: ücretli arama yok)
for (const f of ["lib/keyword-difficulty.ts", "app/api/rankings/kd/route.ts"]) {
  const src = readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
  assert.ok(!/serpapi\.com|googleSerp|serpKeyFor|checkRank|from "@\/lib\/(serp|aio|aio-run|integrations)"/.test(src), `${f} SerpApi'ye dokunuyor`);
}
console.log("ok");
