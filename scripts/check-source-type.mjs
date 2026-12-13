// E-ticaret kaynak tipi. Çalıştır: node --experimental-strip-types scripts/check-source-type.mjs
import assert from "node:assert/strict";
import { isRetailSource } from "../lib/source-type.ts";

assert.ok(isRetailSource("www.trendyol.com", []), "bilinen pazar yeri");
assert.ok(isRetailSource("akakce.com", ["https://www.akakce.com/kopek-mamasi.html"]));
assert.ok(isRetailSource("petzzshop.com", ["https://www.petzzshop.com/blog/en-iyi-kedi-mamasi-markalari"]), "alan adında shop");
assert.ok(isRetailSource("ornek.com", ["https://ornek.com/kedi-mamasi-p-123", "https://ornek.com/urun/1"]), "adreslerin yarısı mağaza sinyali");
assert.ok(!isRetailSource("mismama.com", ["https://www.mismama.com/blog/icerik/en-iyi-kisirlastirilmis-kedi-mamalari"]), "sinyal yoksa Kurumsal kalır");
assert.ok(!isRetailSource("wsava.org", ["https://wsava.org/global-guidelines/"]));
assert.ok(!isRetailSource("digitalmarketing.com", ["https://digitalmarketing.com/blog"]), "pazarlama ajansı mağaza değil");
assert.ok(isRetailSource("petmarket.com.tr", []));
assert.ok(!isRetailSource("experix.com.tr", ["https://experix.com.tr/oto-ekspertiz-fiyatlari/", "https://experix.com.tr/fiyatlar/"]), "hizmet fiyat sayfası mağaza değil");
assert.ok(!isRetailSource("allianz.com.tr", ["https://www.allianz.com.tr/tr_TR/urunler/arac-sigortalari/kasko-sigortasi.html"]), "sigorta ürünleri mağaza değil");
console.log("check-source-type: ok");

import { classifyDomain } from "../lib/source-type.ts";
assert.equal(classifyDomain("files.tse.org.tr", "arabam.com", []), "Government", ".org.tr kamu kurumu");
assert.equal(classifyDomain("www.bddk.org.tr", "x.com", []), "Government");
assert.equal(classifyDomain("otobanhaber.com.tr", "x.com", []), "Editorial", "adında haber geçen site");
assert.equal(classifyDomain("experix.com.tr", "x.com", []), "Corporate");
assert.equal(classifyDomain("vetcenter.purina.com.tr", "purina.com.tr", []), "You", "alt alan adı sahibine ait");
assert.equal(classifyDomain("www.sahibinden.com", "arabam.com", ["sahibinden.com"]), "Competitor");
assert.equal(classifyDomain("onedio.com", "x.com", []), "Editorial");
assert.equal(classifyDomain("petblog.com.tr", "x.com", []), "Editorial", "adında blog geçen site");
const { refineStoredType } = await import("../lib/source-type.ts");
assert.equal(refineStoredType("onedio.com", "Corporate"), "Editorial", "eski kayıttaki Kurumsal güncellenir");
assert.equal(refineStoredType("onedio.com", "Competitor"), "Competitor", "rakip kararı korunur");
assert.equal(refineStoredType("experix.com.tr", "Corporate"), "Corporate");
console.log("check-source-type (classifyDomain): ok");
