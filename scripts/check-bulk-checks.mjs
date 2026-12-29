// Sayfa tipi + yeni ucuz kontroller (beklenen şema, og:description, tekrarlı meta, eski HTML, metin oranı).
import assert from "node:assert/strict";
import { register } from "node:module";
import * as cheerio from "cheerio";
// Bu libler "@/…" ve uzantısız import kullanıyor: Next'in çözümlemesini burada taklit et.
const root = new URL("../", import.meta.url).href;
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, next) {
  if (s.startsWith("@/")) s = ${JSON.stringify(root)} + s.slice(2);
  if ((s.startsWith(".") || s.startsWith("file:")) && !/[.][a-z]+$/.test(s)) { try { return await next(s + ".ts", c); } catch {} }
  return next(s, c);
}`));
const { pageTypeOf } = await import("../lib/site-bulk-crawler.ts");
const { buildBulkResult, stillHas, PAGE_LOCAL_ISSUES } = await import("../lib/bulk-analysis.ts");
const { ISSUE_LABEL, ISSUE_SEVERITY, ISSUE_INFO } = await import("../lib/bulk-labels.ts");

const t = (url, html, art = false) => pageTypeOf(url, cheerio.load(html), html.toLowerCase(), art);
assert.equal(t("https://a.com/", "<p>x</p>"), "home");
assert.equal(t("https://a.com/u/1", '<meta property="og:type" content="product">'), "product");
assert.equal(t("https://a.com/u/2", "<button>Sepete Ekle</button>"), "product");
assert.equal(t("https://a.com/blog/x", "<p>x</p>", true), "article");
assert.equal(t("https://a.com/subeler/kadikoy", "<p>x</p>"), "local");
assert.equal(t("https://a.com/hakkimizda", "<p>x</p>"), null);

const metrics = (o) => ({ responseMs: 100, htmlKb: 10, imagesTotal: 0, imagesMissingAlt: 0, internalOut: 3, externalOut: 0, inlinks: 2, depth: 1, h2Count: 2, schemaTypes: [], hasViewport: true, lang: "tr", hasOpenGraph: true, redirectTarget: null, redirectChain: false, brokenOutlinks: [], inSitemap: true, orphan: false, mixedContent: 0, ...o });
const row = (url, m) => ({ url, statusCode: 200, indexable: true, title: "t " + url, titleLength: 40, metaDescription: "d " + url, metaDescriptionLength: 100, h1: "h", h1Count: 1, wordCount: 500, canonical: url, metaRobots: null, metrics: m });
const r = buildBulkResult([
  row("https://a.com/p", metrics({ schemaTypes: ["Organization"], tech: { pageType: "product", ogDescription: false, dupMeta: ["canonical"], deprecated: ["center"], textRatio: 3 } })),
  row("https://a.com/q", metrics({ schemaTypes: ["Product"], tech: { pageType: "product", ogDescription: true, dupMeta: [], deprecated: [], textRatio: 30 } })),
  row("https://a.com/r", metrics({ schemaTypes: [] })),
], "x", []);
const [p, q, rr] = r.rows.map((x) => x.issues);
for (const c of ["missing-expected-schema", "missing-og-description", "duplicate-meta-tags", "deprecated-html", "low-text-ratio"]) {
  assert.ok(p.includes(c), c);
  assert.ok(!q.includes(c), "q " + c);
  assert.ok(ISSUE_LABEL[c] && ISSUE_SEVERITY[c] && ISSUE_INFO[c], "label " + c);
}
assert.ok(!p.includes("missing-schema"));
assert.ok(rr.includes("missing-schema") && !rr.includes("missing-expected-schema"));
// "Düzelttim" doğrulaması: yalnızca sorunu hâlâ taşıyan adresler döner; yerel kodlar gerçekten sayfa tek başına taranınca çıkar.
const fixed = row("https://a.com/q", metrics({ schemaTypes: ["Product"], tech: { pageType: "product", ogDescription: true, dupMeta: [], deprecated: [], textRatio: 30 } }));
const broken = row("https://a.com/p", metrics({ schemaTypes: [], tech: { pageType: "product", ogDescription: true, dupMeta: ["title"], deprecated: [], textRatio: 30 } }));
assert.deepEqual(stillHas("missing-expected-schema", [fixed, broken]), ["https://a.com/p"]);
assert.deepEqual(stillHas("duplicate-meta-tags", [fixed]), []);
for (const c of p) if (!PAGE_LOCAL_ISSUES.has(c)) assert.fail("yerel olmayan kod tek sayfada çıktı: " + c);
assert.ok(!PAGE_LOCAL_ISSUES.has("orphan-page") && !PAGE_LOCAL_ISSUES.has("duplicate-title") && !PAGE_LOCAL_ISSUES.has("broken-images"));
console.log("ok: bulk-checks");

// Site haritasında canonical olmayan adres: yalnız harita bulunduysa ve adres canonical'dan farklıysa.
{
  const assets = (sitemapFound) => ({ externalLinks: {}, images: {}, duplicateGroups: [], site: { https: true, hsts: true, httpRedirectsToHttps: true, sitemapFound } });
  const dbl = { ...row("https://a.com/x//", metrics({})), canonical: "https://a.com/x/" };
  const ok = row("https://a.com/y/", metrics({}));
  const [d, o] = buildBulkResult([dbl, ok], "x", [], assets(true)).rows.map((x) => x.issues);
  assert.ok(d.includes("noncanonical-in-sitemap") && !o.includes("noncanonical-in-sitemap"));
  assert.ok(!buildBulkResult([dbl], "x", [], assets(false)).rows[0].issues.includes("noncanonical-in-sitemap"), "harita yoksa işaretlenmez");
  assert.ok(ISSUE_LABEL["noncanonical-in-sitemap"] && ISSUE_INFO["noncanonical-in-sitemap"]);
  console.log("ok: bulk-checks noncanonical-in-sitemap");
}
