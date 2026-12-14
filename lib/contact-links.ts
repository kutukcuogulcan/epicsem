/** Ajansın yazdığı serbest iletişim metninden tıklanabilir bağlantılar: e-posta, telefon, (Türk cep numarasıysa) WhatsApp. */
export function contactLinks(text: string): { label: string; href: string }[] {
  const out: { label: string; href: string }[] = [];
  for (const m of text.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) ?? []) out.push({ label: "E-posta gönder", href: `mailto:${m}` });
  for (const m of text.replace(/[\w.+-]+@\S+/g, " ").match(/\+?[\d\s().-]{10,}/g) ?? []) {
    let d = m.replace(/\D/g, "");
    if (d.length === 11 && d.startsWith("0")) d = "90" + d.slice(1);
    else if (d.length === 10 && !m.trim().startsWith("+")) d = "90" + d;
    if (d.length < 11 || d.length > 15) continue;
    out.push({ label: "Ara", href: `tel:+${d}` });
    if (/^905\d{9}$/.test(d)) out.push({ label: "WhatsApp", href: `https://wa.me/${d}` });
  }
  return out;
}
