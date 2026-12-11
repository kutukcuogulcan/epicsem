// DataForSEO ChatGPT LLM Scraper cevabının ayrıştırılması (belgedeki örnek yapı).
import assert from "node:assert/strict";
import { parseScraperResult } from "../lib/chatgpt-scraper.ts";

const r = parseScraperResult({
  model: "gpt-4o",
  markdown: "En iyi kedi maması: **Pro Plan** [purina](https://www.purina.com.tr/x).",
  sources: [{ type: "chat_gpt_source", url: "https://www.purina.com.tr/x", domain: "purina.com.tr" }, { url: "javascript:alert(1)" }],
  search_results: [{ url: "https://a.com/1" }, { url: "https://a.com/1" }, { url: "https://b.com/2" }],
  fan_out_queries: ["kedi maması en iyi", ""],
  items: [
    { type: "chat_gpt_text", markdown: "x", sources: [{ url: "https://c.com/3" }] },
    {
      type: "chat_gpt_products",
      items: [
        { type: "chat_gpt_products_element", title: "Pro Plan Sterilised 10 kg", price: 2499.9, currency: "TRY", merchants: "Trendyol + others", domain: "trendyol.com", url: "https://trendyol.com/p", images: ["https://img/1.jpg"], rating: { rating_type: "Max5", value: 4.6, votes_count: 812, rating_max: 5 } },
        { type: "chat_gpt_products_element", title: "Felix", price: null, rating: null },
        { type: "chat_gpt_products_element", title: "" },
      ],
    },
  ],
});
assert.equal(r.model, "ChatGPT arayüzü (gpt-4o)");
assert.ok(r.text.startsWith("En iyi kedi maması"));
assert.deepEqual(r.sources, ["https://www.purina.com.tr/x", "https://c.com/3"], "yalnız http(s), tekrarsız, öğe kaynakları dahil");
assert.deepEqual(r.retrieved, ["https://a.com/1", "https://b.com/2"]);
assert.deepEqual(r.queries, ["kedi maması en iyi"]);
assert.equal(r.products.length, 2, "başlıksız ürün atılır");
assert.deepEqual(r.products[0], { title: "Pro Plan Sterilised 10 kg", price: 2499.9, currency: "TRY", merchants: "Trendyol + others", domain: "trendyol.com", url: "https://trendyol.com/p", image: "https://img/1.jpg", rating: { value: 4.6, max: 5, votes: 812 } });
assert.equal(r.products[1].price, null);
assert.equal(r.products[1].rating, null);
// markdown yoksa öğelerden birleştirilir; boş sonuç çökmez
assert.equal(parseScraperResult({ items: [{ markdown: "a" }, { markdown: "b" }] }).text, "a\n\nb");
assert.deepEqual(parseScraperResult(null).products, []);
console.log("ok: chatgpt-scraper");
