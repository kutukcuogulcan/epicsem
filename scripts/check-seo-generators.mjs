import assert from "node:assert/strict";
import { buildGenPrompt, clip, normalizeGen } from "../lib/seo-generators.ts";

assert.equal(clip("kısa", 60), "kısa");
const c = clip("Bu çok uzun bir başlık ve kesinlikle altmış karakteri geçecek kadar uzun yazıldı", 60);
assert.ok(c.length <= 60 && !c.endsWith(" "), c);

const page = { url: "https://x.com/a", title: "Eski", metaDescription: null, h1s: ["Koşu"], images: [{ src: "https://x.com/1.jpg", alt: null }, { src: "https://x.com/2.jpg", alt: "var" }, { src: "https://x.com/3.jpg", alt: " " }], existingSchemaTypes: [], bodyText: "metin" };
const pr = buildGenPrompt(page);
assert.ok(pr.includes("1.jpg") && pr.includes("3.jpg") && !pr.includes("2.jpg"));

const r = normalizeGen({ title: "x".repeat(80), metaDescription: "Açıklama", schema: { "@type": "Article", headline: "H" }, alts: [{ src: "https://x.com/1.jpg", alt: "koşu ayakkabısı" }, { src: "https://x.com/2.jpg", alt: "olan" }, { src: "https://evil.com/x.jpg", alt: "uydurma" }, { src: "https://x.com/1.jpg", alt: "tekrar" }] }, page);
assert.ok(r.title.suggested.length <= 60);
assert.equal(r.schema["@context"], "https://schema.org");
assert.equal(r.schemaType, "Article");
assert.deepEqual(r.alts, [{ src: "https://x.com/1.jpg", alt: "koşu ayakkabısı" }]);
assert.equal(r.imagesMissingAlt, 2);
assert.equal(normalizeGen({ schema: [1] }, page).schema, null);
assert.equal(normalizeGen(null, page).alts.length, 0);
console.log("seo-generators ok");
