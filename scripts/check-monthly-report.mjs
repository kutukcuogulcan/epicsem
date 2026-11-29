// Aylık müşteri raporu: dönem süzme ve sıralama. Çalıştır: node --experimental-strip-types scripts/check-monthly-report.mjs
import assert from "node:assert/strict";
import { buildMonthly } from "../lib/monthly-report.ts";

const a = (id, status, impact, doneAt = null) => ({ id, domain: "x.com", key: `k${id}`, title: `iş ${id}`, why: "", impact, effort: "orta", status, createdAt: "2026-10-01T00:00:00Z", doneAt, doneVisibility: doneAt ? 0.5 : null });
const m = buildMonthly({
  now: "2026-11-30T12:00:00Z",
  days: 30,
  tests: [
    { at: "2026-10-20T00:00:00Z", visibility: 0.5, demo: false },
    { at: "2026-10-28T00:00:00Z", visibility: 0.9, demo: true },
    { at: "2026-11-10T00:00:00Z", visibility: 0.6, demo: false },
    { at: "2026-11-25T00:00:00Z", visibility: 0.7, demo: false },
  ],
  actions: [a(1, "done", "yüksek", "2026-11-12T00:00:00Z"), a(2, "done", "orta", "2026-10-01T00:00:00Z"), a(3, "open", "düşük"), a(4, "open", "yüksek"), a(5, "doing", "orta"), a(6, "dismissed", "yüksek")],
  articles: [{ title: "Yeni", url: "https://x.com/y", publishedAt: "2026-11-15T00:00:00Z" }, { title: "Eski", url: null, publishedAt: "2026-09-01T00:00:00Z" }, { title: "Taslak", url: null, publishedAt: null }],
});
assert.deepEqual(m.start, { at: "2026-10-20T00:00:00Z", visibility: 0.5 }, "başlangıç: dönemden önceki son gerçek test (demo sayılmaz)");
assert.equal(m.end.visibility, 0.7);
assert.equal(m.tests.length, 2);
assert.deepEqual(m.done.map((d) => d.title), ["iş 1"], "yalnızca dönemde yapılanlar");
assert.deepEqual(m.published.map((p) => p.title), ["Yeni"]);
assert.deepEqual(m.next.map((n) => n.title), ["iş 5", "iş 4", "iş 3"], "önce yapılıyor, sonra etkisi yüksek; gizlenen yok");
// Dönemden önce test yoksa başlangıç dönemin ilk testi.
assert.equal(buildMonthly({ now: "2026-11-30T00:00:00Z", days: 30, tests: [{ at: "2026-11-10T00:00:00Z", visibility: 0.4, demo: false }], actions: [], articles: [] }).start.visibility, 0.4);
console.log("check-monthly-report: ok");
