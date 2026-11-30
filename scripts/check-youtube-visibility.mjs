// YouTube görünürlüğü. Çalıştır: node --experimental-strip-types scripts/check-youtube-visibility.mjs
import assert from "node:assert/strict";
import { citedVideos, classifyResults, summarize, videoId } from "../lib/youtube-visibility.ts";

assert.equal(videoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3"), "dQw4w9WgXcQ");
assert.equal(videoId("https://youtu.be/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
assert.equal(videoId("https://m.youtube.com/shorts/abcDEF12345"), "abcDEF12345");
assert.equal(videoId("https://www.youtube.com/@kanal"), null, "kanal sayfası video değil");
assert.equal(videoId("https://notyoutube.com/watch?v=x"), null);

const qs = classifyResults(
  [{ question: "en iyi kedi maması", videos: [
    { id: "1", title: "Royal Canin inceleme", channel: "Kedi Dünyası" },
    { id: "2", title: "Mama rehberi", channel: "Purina Türkiye" },
    { id: "3", title: "Hangisi?", channel: "Royal Canin TR" },
  ] }, { question: "kısır kedi", videos: [{ id: "4", title: "x", channel: "Veteriner Ali" }] }],
  ["Purina", "Pro Plan"],
  [{ name: "Royal Canin" }],
);
assert.deepEqual(qs[0].videos.map((v) => v.owner), ["diğer", "sen", "rakip"], "sahiplik kanal adından; başlıkta rakip adı geçmesi videoyu rakibin yapmaz");
assert.equal(qs[0].ownRank, 2);
assert.equal(qs[1].ownRank, null);
const s = summarize(qs);
assert.deepEqual([s.questions, s.ownIn, s.rivalIn], [2, 1, 1]);

const run = (q, urls) => ({ engine: "google", model: "m", promptText: q, topic: "", branded: false, mentioned: false, position: null, sentiment: null, responseText: "", citations: urls.map((url) => ({ url, domain: new URL(url).hostname, isOwnDomain: false })) });
const c = citedVideos([run("a", ["https://youtu.be/AAAAAAAAAAA", "https://x.com"]), run("b", ["https://www.youtube.com/watch?v=AAAAAAAAAAA"])]);
assert.deepEqual(c.map((v) => [v.id, v.answers]), [["AAAAAAAAAAA", 2]], "aynı video farklı adreslerle tek kayıt");
console.log("check-youtube-visibility: ok");
