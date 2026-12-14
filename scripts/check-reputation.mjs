// İtibar taraması. Çalıştır: node --experimental-strip-types scripts/check-reputation.mjs
import assert from "node:assert/strict";
import { reputationQuestions, reputationReport, reviewKind } from "../lib/reputation.ts";

assert.equal(reputationQuestions("Örnek")[0], "Örnek güvenilir mi?");
assert.equal(reviewKind("www.sikayetvar.com", "ornek.com"), "complaint");
assert.equal(reviewKind("blog.ornek.com", "ornek.com"), "own");
assert.equal(reviewKind("m.eksisozluk.com", "ornek.com"), "community");
assert.equal(reviewKind("haber.com", "ornek.com"), "other");

const run = (engine, promptText, responseText, domains = []) => ({ engine, model: "m", promptText, topic: "Genel", branded: true, mentioned: true, position: null, sentiment: null, responseText, citations: domains.map((d) => ({ url: `https://${d}/x`, domain: d, isOwnDomain: false })) });
const brand = { name: "Örnek Market", domain: "ornekmarket.com" };
const runs = [
  run("openai", "Örnek Market güvenilir mi?", "Örnek Market güvenilir ve popüler bir mağazadır.", ["sikayetvar.com", "ornekmarket.com"]),
  run("anthropic", "Örnek Market güvenilir mi?", "Örnek Market hakkında kargo gecikmesi şikayetleri var ve fiyatları pahalı bulunuyor.", ["sikayetvar.com", "eksisozluk.com"]),
  run("openai", "Örnek Market hakkında şikayetler neler?", "Bu konuda bilgim yok."),
  run("anthropic", "Örnek Market hakkında şikayetler neler?", "Örnek Market Şikayetvar'da cevap vermiyor. Örnek Market Şikayetvar profilinde yavaş."),
];
const r = reputationReport(runs, brand);
assert.equal(r.answers, 4);
assert.ok(r.negatives.every((n) => !/şikayetvar/i.test(n.term)), "site adı olumsuz ifade değil");
assert.equal(r.byEngine.length, 2);
assert.ok(r.byEngine.find((e) => e.engine === "openai").sentiment > 50, "olumlu cevap 50 üstü");
assert.ok(r.byEngine.find((e) => e.engine === "anthropic").sentiment < 50, "şikâyetli cevap 50 altı");
assert.equal(r.questions.length, 2);
assert.equal(r.questions[1].answers[0].excerpt, null); // marka geçmeyen cevapta alıntı yok
assert.match(r.questions[0].answers[1].excerpt, /şikayet/);
assert.deepEqual(r.sources.slice(0, 2), [{ domain: "sikayetvar.com", kind: "complaint", count: 2 }, { domain: "eksisozluk.com", kind: "community", count: 1 }]);
assert.equal(r.sources.at(-1).kind, "own");
console.log("reputation ok");

// Haftalık takip: önceki taramaya göre fark
const { reputationChange } = await import("../lib/reputation.ts");
const prev = { sentiment: 61, sources: [{ domain: "sikayetvar.com", kind: "complaint", count: 2 }] };
const cur = { sentiment: 48, sources: [{ domain: "sikayetvar.com", kind: "complaint", count: 3 }, { domain: "eksisozluk.com", kind: "community", count: 1 }, { domain: "haber.com", kind: "other", count: 1 }] };
assert.deepEqual(reputationChange(prev, cur, "2026-12-07"), { since: "2026-12-07", sentimentDelta: -13, from: 61, to: 48, newReviewSources: ["eksisozluk.com"] });
assert.equal(reputationChange({ sentiment: null, sources: [] }, cur, "x").sentimentDelta, null);
console.log("reputation change ok");
