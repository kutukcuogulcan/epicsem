// AI trafiği (GA4). Çalıştır: node --experimental-strip-types scripts/check-ai-traffic.mjs
import assert from "node:assert/strict";
import { generateKeyPairSync, createVerify } from "node:crypto";
import { engineOf, summarizeAiTraffic, parseGa4Rows, aiSessionsByPage } from "../lib/ai-traffic.ts";
import { signJwt } from "../lib/google-sa.ts";

assert.equal(engineOf("chatgpt.com"), "ChatGPT");
assert.equal(engineOf("https://chat.openai.com/"), "ChatGPT");
assert.equal(engineOf("perplexity.ai"), "Perplexity");
assert.equal(engineOf("gemini.google.com"), "Gemini");
assert.equal(engineOf("google"), null, "Google organik AI değil");
assert.equal(engineOf("notchatgpt-clone.com"), null);

const rows = parseGa4Rows({ rows: [
  { dimensionValues: [{ value: "chatgpt.com" }, { value: "/kart" }, { value: "20261201" }], metricValues: [{ value: "10" }, { value: "2" }] },
  { dimensionValues: [{ value: "perplexity.ai" }, { value: "/kart" }, { value: "20261202" }], metricValues: [{ value: "5" }, { value: "0" }] },
  { dimensionValues: [{ value: "openai-ads.example" }, { value: "/x" }, { value: "20261202" }], metricValues: [{ value: "99" }, { value: "9" }] },
] });
const s = summarizeAiTraffic(rows, 300);
assert.deepEqual(
  aiSessionsByPage([...rows, { source: "chatgpt.com", page: "/kart?utm_source=chatgpt.com", date: "20261203", sessions: 3, keyEvents: 0 }, { source: "chatgpt.com", page: "(not set)", date: "20261203", sessions: 7, keyEvents: 0 }], "a.com"),
  [{ url: "https://a.com/kart", sessions: 18 }],
  "sorgu dizesi atılır, AI dışı ve (not set) sayılmaz"
);
assert.equal(s.sessions, 15, "süzgeçten kaçan AI dışı kaynak sayılmaz");
assert.equal(s.keyEvents, 2);
assert.equal(s.share, 0.05);
assert.deepEqual(s.engines.map((e) => e.name), ["ChatGPT", "Perplexity"]);
assert.deepEqual(s.pages[0], { page: "/kart", sessions: 15, keyEvents: 2, engines: ["ChatGPT", "Perplexity"] });
assert.deepEqual(s.daily.map((d) => d.date), ["2026-12-01", "2026-12-02"]);

// JWT imzası doğrulanabilir mi
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" }, publicKeyEncoding: { type: "spki", format: "pem" } });
const jwt = signJwt({ client_email: "x@y.iam.gserviceaccount.com", private_key: privateKey }, ["https://www.googleapis.com/auth/analytics.readonly"], 1000);
const [h, c, sig] = jwt.split(".");
assert.ok(createVerify("RSA-SHA256").update(`${h}.${c}`).verify(publicKey, Buffer.from(sig.replace(/-/g, "+").replace(/_/g, "/"), "base64")), "imza doğrulanır");
assert.equal(JSON.parse(Buffer.from(c, "base64").toString()).exp, 4600);
console.log("check-ai-traffic: ok");

// GA4 mülkü projenin sitesine ait mi (başka müşterinin verisi rapora düşmesin)
{
  const { hostMatches } = await import("../lib/ai-traffic.ts");
  const assert = (await import("node:assert/strict")).default;
  assert.equal(hostMatches(["www.ornek.com.tr", "localhost"], "ornek.com.tr"), true);
  assert.equal(hostMatches(["magaza.ornek.com.tr"], "www.ornek.com.tr"), true);
  assert.equal(hostMatches(["baskaornek.com.tr"], "ornek.com.tr"), false);
  assert.equal(hostMatches([], "ornek.com.tr"), false);
}
