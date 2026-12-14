import assert from "node:assert/strict";
import { contactLinks } from "../lib/contact-links.ts";

assert.deepEqual(contactLinks("0532 123 45 67 · info@ajans.com.tr"), [
  { label: "E-posta gönder", href: "mailto:info@ajans.com.tr" },
  { label: "Ara", href: "tel:+905321234567" },
  { label: "WhatsApp", href: "https://wa.me/905321234567" },
]);
assert.deepEqual(contactLinks("(0212) 555-00-11"), [{ label: "Ara", href: "tel:+902125550011" }]);
assert.deepEqual(contactLinks("+44 20 7946 0958"), [{ label: "Ara", href: "tel:+442079460958" }]);
assert.deepEqual(contactLinks("Ali Bey, hafta içi"), []);
console.log("contact-links ok");
