import assert from "node:assert/strict";
import { markdownToHtml } from "../lib/markdown-html.ts";

// Paylaşılan yazı sayfası bu çıktıyı doğrudan basar: HTML ve tehlikeli linkler geçmemeli.
const xss = markdownToHtml('<script>alert(1)</script>\n\n[a](javascript:alert(1)) [b](https://x.com/"onmouseover=alert(1)) <img src=x onerror=alert(1)>');
assert.ok(!/<script|<img|href="javascript/i.test(xss), xss);
assert.ok(!/"onmouseover/.test(xss), xss);
assert.ok(xss.includes("&lt;script&gt;"));

const h = markdownToHtml("## Başlık\n\n- bir\n- iki\n\n**kalın** [link](https://ornek.com)");
assert.ok(h.includes('<h2 id="baslik">Başlık</h2>'), h);
assert.ok(h.includes("<ul><li>bir</li><li>iki</li></ul>") || (h.includes("<li>bir</li>") && h.includes("<ul>")), h);
assert.ok(h.includes('<strong>kalın</strong> <a href="https://ornek.com">link</a>'), h);
console.log("markdown-html ok");
