import Breadcrumb from "@/components/Breadcrumb";
import { CONTACT_EMAIL } from "@/lib/site";

export interface LegalSection {
  title: string;
  body: React.ReactNode;
}

/** Yasal metin sayfası (gizlilik, şartlar, KVKK, mesafeli satış): hukukçu onayı bekleyen taslak uyarısı + bölümler. */
export default function LegalPage({ title, sections }: { title: string; sections: LegalSection[] }) {
  return (
    <div className="space-y-8 max-w-3xl">
      <div className="space-y-2">
        <Breadcrumb items={[{ label: "Ana Sayfa", href: "/" }, { label: title }]} />
        <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
      </div>

      <div className="card border-warn/40 text-sm text-ink/70">
        <strong className="text-warn-ink">Taslak metin.</strong> Hizmetin gerçekte ne yaptığını anlatır, ancak bir hukuk danışmanı tarafından gözden
        geçirilmedi; satışa açmadan önce avukata onaylatılmalıdır. [NEEDS: …] ile işaretli alanlar (şirket bilgileri gibi) doldurulmadan metin
        geçerli değildir. İletişim adresi ({CONTACT_EMAIL}) gerçek bir destek adresiyle değiştirilmelidir.
      </div>

      <div className="space-y-6">
        {sections.map((s) => (
          <section key={s.title} className="space-y-2">
            <h2 className="font-bold text-lg">{s.title}</h2>
            <div className="text-sm text-ink/60 space-y-2">{s.body}</div>
          </section>
        ))}
      </div>
    </div>
  );
}
