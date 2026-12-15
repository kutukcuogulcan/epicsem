import { slugify } from "./article-post.ts";

/** Hafif markdown → HTML (bağımlılık yok). Başlıklar, madde/numaralı listeler, tablolar,
 * alıntılar, kalın/italik/kod ve bağlantılar. Başlıklara içindekiler için id verilir. */
export function markdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const html: string[] = [];
  let list: "ul" | "ol" | null = null;
  let table: string[][] | null = null;
  const used = new Map<string, number>();

  // " de kaçırılır: aksi halde [x](https://a"onmouseover=…) link özelliğine kod sokar.
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  function inline(text: string): string {
    return esc(text)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(?<!\*)\*(?!\*)(.+?)\*(?!\*)/g, "<em>$1</em>")
      .replace(/\[([^\]]+)\]\(((?:https?:\/\/|#|\/)[^\s)]*)\)/g, '<a href="$2">$1</a>');
  }
  function closeList() {
    if (list) html.push(`</${list}>`);
    list = null;
  }
  function closeTable() {
    if (!table) return;
    const rows = table.filter((r) => !r.every((c) => /^:?-{2,}:?$/.test(c)));
    if (rows.length) {
      const [head, ...body] = rows;
      html.push("<table>", `<thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead>`, "<tbody>");
      for (const r of body) html.push(`<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`);
      html.push("</tbody>", "</table>");
    }
    table = null;
  }
  function anchor(text: string): string {
    const base = slugify(text.replace(/[*_`]/g, "")) || "bolum";
    const n = used.get(base) ?? 0;
    used.set(base, n + 1);
    return n ? `${base}-${n + 1}` : base;
  }

  for (const raw of lines) {
    const line = raw.trim();
    if (/^\|.*\|$/.test(line)) {
      closeList();
      (table ??= []).push(line.slice(1, -1).split("|").map((c) => c.trim()));
      continue;
    }
    closeTable();
    if (line === "") {
      closeList();
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      closeList();
      const level = heading[1].length;
      const id = level === 2 || level === 3 ? ` id="${anchor(heading[2])}"` : "";
      html.push(`<h${level}${id}>${inline(heading[2])}</h${level}>`);
      continue;
    }
    const bullet = line.match(/^[-*]\s+(.*)$/);
    const num = line.match(/^\d+[.)]\s+(.*)$/);
    if (bullet || num) {
      const kind = bullet ? "ul" : "ol";
      if (list !== kind) {
        closeList();
        html.push(`<${kind}>`);
        list = kind;
      }
      html.push(`<li>${inline((bullet ?? num)![1])}</li>`);
      continue;
    }
    closeList();
    const img = line.match(/^!\[([^\]]*)\]\((https:\/\/[^\s)]+)\)$/);
    if (img) {
      html.push(`<figure><img src="${esc(img[2])}" alt="${esc(img[1])}" loading="lazy" /></figure>`);
      continue;
    }
    // Tek başına YouTube adresi: WordPress bunu otomatik gömülü videoya çevirir (oEmbed).
    if (/^https:\/\/(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)[\w-]{11}\S*$/.test(line)) {
      html.push(`<p>${esc(line)}</p>`);
      continue;
    }
    const quote = line.match(/^>\s?(.*)$/);
    if (quote) {
      html.push(`<blockquote><p>${inline(quote[1])}</p></blockquote>`);
      continue;
    }
    html.push(`<p>${inline(line)}</p>`);
  }
  closeList();
  closeTable();
  return html.join("\n");
}
