/**
 * Sayfa Analizi'nin AI içerik kontrolleri (Sayfa Analizi'nin mevcut AI çağrısına eklenir, ek sorgu yok).
 * ok: true = var/uyumlu, false = eksik/çelişkili, null = bu sayfa için geçerli değil ya da belirlenemedi.
 */
export const CONTENT_CHECKS = [
  ["meta-vs-content", "Meta açıklama sayfa içeriğiyle uyumlu", "Does the meta description contradict the page content (different numbers, ages, rates, terms)? ok=false only for a real contradiction."],
  ["title-vs-content", "Başlık sayfa içeriğiyle uyumlu", "Does the <title>/H1 promise something the content doesn't deliver?"],
  ["promise-vs-content", "Kampanya/teklif vaadi içerikte karşılanıyor", "If the title/meta/H1 promises an offer (discount, installments, free shipping…), is it actually on the page? null if no offer is promised."],
  ["intent-headings", "Başlıklar arama niyetine uygun", "Are H2/H3s phrased as what a searcher asks (e.g. 'How do I log in with face ID?') rather than generic labels ('General features')?"],
  ["tldr", "Başta kısa özet var", "Is there a 1-3 sentence summary / direct answer near the top?"],
  ["benefits", "Fayda listesi var", "Is there a clear list of benefits for the reader?"],
  ["faq", "SSS ya da itirazlara cevap var", "Are common questions/objections answered on the page?"],
  ["trust", "Güven unsurları var", "Terms/conditions link, security note, licence, guarantee, return policy — whichever fits the page."],
  ["social-proof", "Sosyal kanıt var", "Reviews, ratings, customer counts, testimonials, awards present on the page?"],
  ["use-case", "Kullanım örneği var", "A concrete example/scenario of using the product or advice?"],
  ["table", "Tablo ya da karşılaştırma var", "A table/comparison where the content compares options, prices or plans? null if nothing to compare."],
  ["differentiation", "Rakipten farkı söyleniyor", "Does the page say why this one vs alternatives?"],
  ["contact", "İletişim bilgisi var", "Phone, email, form, chat or address reachable from the content?"],
  ["local", "Şube/yerel bilgi (ad, adres, telefon) var", "Only for local/branch/store pages; null otherwise."],
] as const;

export interface ContentCheck {
  key: string;
  label: string;
  ok: boolean | null;
  /** Sayfadan alıntı ya da kısa gözlem. */
  evidence: string;
  fix: string;
}

export function contentChecksPrompt(): string {
  return `## 11. Content checks
For each key below return { "key", "ok": true | false | null, "evidence": "short quote from the page (exact words) or a one-line observation", "fix": "one concrete sentence; empty if ok" }. Write "evidence" (apart from exact quotes) and "fix" in Turkish, each under 160 characters. Judge ONLY from the extracted content. ok=null when not applicable or the truncated text is not enough to judge — never guess.
${CONTENT_CHECKS.map(([k, , q]) => `- ${k}: ${q}`).join("\n")}`;
}

const CONTRADICTION = new Set(["meta-vs-content", "title-vs-content", "promise-vs-content"]);
const norm = (s: string) => s.toLocaleLowerCase("tr").replace(/\s+/g, " ").trim();

/**
 * Model çıktısını sabit listeye oturtur. Çelişki iddiaları ("false") ancak alıntı sayfa metninde geçiyorsa kalır;
 * alıntı sayfada yoksa (uydurma olabilir) sonuç "belirlenemedi" olur.
 */
export function normalizeContentChecks(raw: unknown, pageText: string): ContentCheck[] {
  const list = Array.isArray(raw) ? raw : [];
  if (!list.length) return []; // model alanı döndürmediyse bölüm hiç gösterilmez
  const text = norm(pageText);
  return CONTENT_CHECKS.map(([key, label]) => {
    const r = list.find((x: any) => x?.key === key) as any;
    let ok: boolean | null = r?.ok === true ? true : r?.ok === false ? false : null;
    const evidence = typeof r?.evidence === "string" ? r.evidence.trim().slice(0, 300) : "";
    const quote = evidence.replace(/^["'“”‘’«]+|["'“”‘’»]+$/g, "");
    if (ok === false && CONTRADICTION.has(key) && !(quote.length >= 8 && text.includes(norm(quote)))) ok = null;
    return { key, label, ok, evidence, fix: ok === false && typeof r?.fix === "string" ? r.fix.trim().slice(0, 300) : "" };
  });
}
