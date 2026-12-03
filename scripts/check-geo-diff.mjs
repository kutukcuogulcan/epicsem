// İki GEO testi arasındaki farkın doğru sayıldığını doğrular. Çalıştır: node --experimental-strip-types scripts/check-geo-diff.mjs
import assert from "node:assert/strict";
import { diffRuns } from "../lib/geo-diff.ts";

const c = (prompt, engine, status, rivals = [], sources = []) => ({ prompt, engine, status, ownRank: null, rivals, sources });
const prev = [c("A", "openai", "lost", ["Mikro"], ["x.com"]), c("B", "openai", "won"), c("C", "google", "mentioned", ["Logo"], ["y.com"]), c("ESKİ", "openai", "won")];
const cur = [c("A", "openai", "won"), c("B", "openai", "lost", ["BizimHesap"]), c("C", "google", "mentioned", ["Logo", "BizimHesap"], ["y.com", "z.com"]), c("YENİ", "openai", "lost")];

const d = diffRuns(prev, cur);
// Yalnızca iki testte de olan çiftler (ESKİ / YENİ sayılmaz).
assert.equal(d.compared, 3);
assert.deepEqual(d.gained.map((g) => g.prompt), ["A"]);
assert.deepEqual(d.lost.map((l) => [l.prompt, l.rivals]), [["B", ["BizimHesap"]]]);
// Görünürlük aynı çiftler üzerinden: önce 2/3 (B, C), sonra 2/3 (A, C).
assert.equal(d.visibilityBefore, 2 / 3);
assert.equal(d.visibilityAfter, 2 / 3);
// BizimHesap 0 → 2 cevap, Mikro 1 → 0; Logo değişmedi.
assert.deepEqual(d.rivals, [{ name: "BizimHesap", before: 0, after: 2 }, { name: "Mikro", before: 1, after: 0 }]);
assert.deepEqual(d.newSources, ["z.com"]);
assert.deepEqual(d.goneSources, ["x.com"]);
assert.equal(diffRuns([], cur).compared, 0);
// Neden değişti: openai'de A kazanıldı, B kaybedildi → oran aynı (1/2 → 1/2), listede yok; google değişmedi.
assert.deepEqual(d.byEngine, []);
{
  const p2 = [c("A", "openai", "lost"), c("B", "google", "won")].map((x) => ({ ...x, topic: x.prompt === "A" ? "Kasko" : "Ekspertiz" }));
  const c2 = [c("A", "openai", "won"), c("B", "google", "lost")].map((x) => ({ ...x, topic: x.prompt === "A" ? "Kasko" : "Ekspertiz" }));
  const d2 = diffRuns(p2, c2);
  assert.deepEqual(d2.byEngine.map((x) => [x.key, x.before, x.after]), [["openai", 0, 1], ["google", 1, 0]]);
  assert.deepEqual(d2.byTopic.map((x) => [x.key, x.before, x.after]), [["Kasko", 0, 1], ["Ekspertiz", 1, 0]]);
}

console.log("check-geo-diff: ok");

import { notableDrop } from "../lib/geo-diff.ts";
{
  const mk = (st) => ["p1", "p2", "p3", "p4", "p5"].flatMap((p, i) => ["openai", "anthropic"].map((e) => c(p, e, st(p, e, i))));
  const before = mk(() => "won");
  // Claude'da 3 cevap kayboldu: %100 → %70, 3 düşüş → uyarı, en çok düşen motor Claude.
  const drop = notableDrop(diffRuns(before, mk((p, e, i) => (e === "anthropic" && i < 3 ? "lost" : "won"))));
  assert.deepEqual(drop, { points: 30, dropped: 3, engine: "anthropic" });
  // Tek cevaplık oynama uyarı değil.
  assert.equal(notableDrop(diffRuns(before, mk((p, e, i) => (e === "openai" && i === 0 ? "lost" : "won")))), null);
  // İlk sıradan "anıldı"ya inmek düşüş değil (görünürlük aynı).
  assert.equal(notableDrop(diffRuns(before, mk(() => "mentioned"))), null);
  // Artış uyarı değil.
  assert.equal(notableDrop(diffRuns(mk(() => "lost"), before)), null);
}
console.log("check-geo-diff (notableDrop): ok");

import { promptAlerts } from "../lib/geo-diff.ts";
{
  const before = [c("A", "openai", "won"), c("A", "anthropic", "mentioned"), c("B", "openai", "mentioned"), c("B", "anthropic", "won"), c("C", "openai", "won")];
  const after = [c("A", "openai", "lost", ["Rakip"]), c("A", "anthropic", "empty"), c("B", "openai", "empty"), c("B", "anthropic", "won"), c("C", "openai", "mentioned", ["Rakip"])];
  const d = diffRuns(before, after);
  assert.deepEqual(promptAlerts(d).map((a) => [a.prompt, a.kind]), [["A", "kayboldu"]], "2 motorda kayıp uyarı; tek motor (B) ve sıra düşüşü (C) değil");
  const pri = promptAlerts(d, new Set(["B", "C"]));
  assert.deepEqual(pri.map((a) => [a.prompt, a.kind]), [["B", "kayboldu"], ["C", "rakip öne geçti"], ["A", "kayboldu"]], "öncelikli sorularda tek motor ve rakibin öne geçmesi de uyarı, önce gelir");
  assert.deepEqual(pri[1].rivals, ["Rakip"]);
}
console.log("check-geo-diff (promptAlerts): ok");
import { rivalOvertakes } from "../lib/geo-diff.ts";
{
  const base = { compared: 10, gained: [], lost: [], newSources: [], goneSources: [], byEngine: [], byTopic: [] };
  const d = { ...base, visibilityBefore: 0.6, visibilityAfter: 0.5, rivals: [{ name: "A", before: 5, after: 7 }, { name: "B", before: 8, after: 9 }, { name: "C", before: 6, after: 6 }] };
  assert.deepEqual(rivalOvertakes(d).map((r) => r.name), ["A"], "yalnızca arkandayken öne geçen rakip");
  const tiny = { ...base, visibilityBefore: 0.5, visibilityAfter: 0.5, rivals: [{ name: "A", before: 5, after: 6 }] };
  assert.deepEqual(rivalOvertakes(tiny), [], "tek cevaplık oynama uyarı değil");
  console.log("check-geo-diff overtakes: ok");
}
