// Sayfa bazında işler. Çalıştır: node --experimental-strip-types scripts/check-page-actions.mjs
import assert from "node:assert/strict";
import { ownPagesFromRuns, pageIssues, pageActionItems } from "../lib/page-actions.ts";

const runs = [
  { retrieved: ["https://www.a.com/kart?utm_source=x", "https://b.com/x"], citations: [{ url: "https://a.com/kart" }] },
  { retrieved: ["https://a.com/kart/", "https://a.com/sss"], citations: [] },
];
assert.deepEqual(ownPagesFromRuns(runs, "a.com"), [{ url: "https://a.com/kart", count: 2 }, { url: "https://a.com/sss", count: 1 }], "kendi sayfaları, cevap başına bir kez");

const body = "<p>" + "kelime ".repeat(200) + "</p>";
const ids = (h) => pageIssues(h).map((i) => i.id);
assert.deepEqual(ids("<html><body><div id=app></div></body></html>"), ["js_only"]);
assert.deepEqual(ids(`<html><head><meta name="description" content="x"></head><body><h1>K</h1><h2>Sıkça Sorulan Sorular</h2>${body}<table><tr><td>a</td></tr><tr><td>b</td></tr></table></body></html>`), ["faq_schema", "table_th"]);
assert.deepEqual(ids(`<html><head><meta name="description" content="x"><script type="application/ld+json">{"@type":"FAQPage"}</script></head><body><h1>K</h1><h2>Sıkça Sorulan Sorular</h2>${body}</body></html>`), [], "şema varsa iş yok");
assert.deepEqual(ids(`<html><body>${body}</body></html>`), ["meta_description", "h1"]);
assert.equal(pageActionItems("https://a.com/kart", 3, pageIssues(`<html><body>${body}</body></html>`))[0].key, "sayfa /kart meta_description");
console.log("check-page-actions: ok");
import { thirdPartyPages, brandsOnPage, earnedActionItem } from "../lib/page-actions.ts";
{
  const runs = [
    { citations: [{ url: "https://liste.com/en-iyi-kartlar?utm_source=openai" }, { url: "https://a.com/kart" }, { url: "https://rakip.com/x" }, { url: "https://haber.com/" }] },
    { citations: [{ url: "https://www.liste.com/en-iyi-kartlar" }] },
  ];
  assert.deepEqual(thirdPartyPages(runs, ["a.com", "rakip.com"]), [{ url: "https://liste.com/en-iyi-kartlar", count: 2 }], "kendi/rakip site ve ana sayfa hariç");
  const html = "<html><head><title>En iyi kartlar</title></head><body><h1>2026'nın en iyi kartları</h1><p>Bonus'un kampanyaları ve Axess puanları öne çıkıyor. Bonuslu alışveriş.</p></body></html>";
  const p = brandsOnPage(html, ["Maximum"], ["Bonus", "Axess", "World"]);
  assert.deepEqual(p, { title: "2026'nın en iyi kartları", own: false, rivals: ["Bonus", "Axess"] }, "kelime sınırı: Bonuslu sayılmaz ama Bonus'un sayılır");
  assert.equal(earnedActionItem("https://liste.com/en-iyi-kartlar", 2, p).impact, "yüksek");
  assert.equal(earnedActionItem("https://liste.com/x", 1, { ...p, own: true }), null, "zaten geçiyorsan iş yok");
  assert.equal(earnedActionItem("https://rakipbanka.com/kart", 5, { title: "Kart", own: false, rivals: ["Axess"] }), null, "tek markalı sayfa (rakibin kendi sayfası) iş değil");
  assert.ok(earnedActionItem("https://blog.com/en-iyi-kedi-mamasi-tavsiye", 1, { title: "En iyi kedi maması", own: false, rivals: ["Royal Canin"] }), "tek rakipli liste sayfası iş");
  console.log("check-page-actions earned: ok");
}
import { pageModifiedAt } from "../lib/page-actions.ts";
{
  const now = new Date("2026-12-03T00:00:00Z");
  const body = "<p>" + "kelime ".repeat(200) + "</p>";
  const html = `<html><head><meta name="description" content="x"><script type="application/ld+json">{"@type":"WebPage","dateModified":"2026-08-01"}</script></head><body><h1>K</h1>${body}</body></html>`;
  const d = pageModifiedAt(html);
  assert.equal(d.toISOString().slice(0, 10), "2026-08-01", "sayfadaki dateModified");
  const st = pageIssues(html, d, now).find((i) => i.id === "stale");
  assert.ok(st && st.detail.includes("124 gün"), "30 günden eski → güncelleme işi");
  assert.equal(pageIssues(html, new Date("2026-11-20"), now).some((i) => i.id === "stale"), false, "yeni sayfa iş değil");
  assert.equal(pageModifiedAt("<html><body>x</body></html>"), null, "tarih yoksa tahmin yok (sunucu başlığına güvenilmez)");
  console.log("check-page-actions stale: ok");
}
{
  const runs = [{ retrieved: ["https://a.com/belge.PDF", "https://a.com/files/x%20y.pdf"], citations: [{ url: "https://a.com/kart" }] }];
  assert.deepEqual(ownPagesFromRuns(runs, "a.com").map((p) => p.url), ["https://a.com/kart"], "PDF sayfa sayılmaz");
  console.log("check-page-actions pdf: ok");
}
