import Link from "next/link";
import Breadcrumb from "@/components/Breadcrumb";
import { CONTACT_EMAIL, company } from "@/lib/site";

export const metadata = {
  title: "İletişim — Epicsem",
  description: "Epicsem'e ulaş: destek ve fatura için e-posta adresi, şirket bilgileri, gizlilik, KVKK ve mesafeli satış metinleri.",
  alternates: { canonical: "/iletisim" },
};

export default function Page() {
  const rows: [string, React.ReactNode][] = [
    ["E-posta", <a key="m" href={`mailto:${CONTACT_EMAIL}`} className="text-accent hover:underline">{CONTACT_EMAIL}</a>],
    ["Ünvan", company("unvan")],
    ["Adres", company("adres")],
    ["Telefon", company("telefon")],
    ["KEP", company("kep")],
  ];
  return (
    <div className="max-w-3xl space-y-8">
      <div className="space-y-2">
        <Breadcrumb items={[{ label: "Ana Sayfa", href: "/" }, { label: "İletişim" }]} />
        <h1 className="text-3xl font-extrabold tracking-tight">İletişim</h1>
        <p className="text-ink/60">Epicsem, Google sıralamanı ve ChatGPT, Gemini ve Google AI Overviews cevaplarındaki görünürlüğünü ölçen Türkçe bir SEO ve AI görünürlük aracıdır. Soru, destek ve fatura talepleri için bize e-postayla yazabilirsin.</p>
      </div>
      <dl className="card divide-y divide-border text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex gap-4 py-3 first:pt-0 last:pb-0">
            <dt className="w-24 shrink-0 font-medium text-ink">{k}</dt>
            <dd className="text-ink/70">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-ink/60">
        Yasal metinler: <Link href="/privacy" className="text-accent hover:underline">Gizlilik</Link> · <Link href="/terms" className="text-accent hover:underline">Kullanım Şartları</Link> · <Link href="/kvkk" className="text-accent hover:underline">KVKK</Link> · <Link href="/mesafeli-satis" className="text-accent hover:underline">Mesafeli Satış ve İade</Link>
      </p>
    </div>
  );
}
