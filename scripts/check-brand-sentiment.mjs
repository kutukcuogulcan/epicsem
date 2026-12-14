// Duygu puanı gerçek ölçüm mü (sabit 70 değil), rakiplere de çıkıyor mu. Çalıştır: node --experimental-strip-types scripts/check-brand-sentiment.mjs
import assert from "node:assert/strict";
import { brandSentiment } from "../lib/brand-perception.ts";

const A = { name: "Alfa" }, B = { name: "Beta" };
assert.equal(brandSentiment("Gama kartı iyi bir seçimdir.", A), null);
assert.equal(brandSentiment("Alfa bir kredi kartı markasıdır.", A), 50, "sinyal yok = nötr");
const t = "Alfa geniş kampanyalarıyla avantajlı ve popüler bir karttır. Beta ise pahalı ve müşteri şikayetleri çok.";
assert.ok(brandSentiment(t, A) > 70, "olumlu");
assert.ok(brandSentiment(t, B) < 40, "olumsuz");
assert.equal(brandSentiment("Alfa'nın kartı sorunsuz çalışır ve yaygın değildir.", A) >= 50, true, "sorunsuz olumsuz değil");
assert.equal(brandSentiment("Alfa, sindirim sorunu olan kediler için formül sunar.", A), 50, "çözdüğü sorun olumsuz değil");
assert.ok(brandSentiment("Alfa'nın yıllık ücreti yüksek bulunabilir.", A) < 50, "fiyat yüksek olumsuz");
// Olumsuzlama
assert.ok(brandSentiment("Alfa güvenilir değil.", A) < 50, "güvenilir değil olumsuz");
assert.ok(brandSentiment("Alfa ile ilgili ciddi bir şikayet yok.", A) >= 50, "şikayet yok olumsuz değil");
assert.ok(brandSentiment("Alfa gerçek bir site, dolandırıcılık durumu söz konusu değil.", A) >= 50, "söz konusu değil olumsuz değil");
assert.ok(brandSentiment("Alfa dolandırıcı olarak anılıyor.", A) < 50, "dolandırıcı olumsuz");
console.log("check-brand-sentiment OK");
