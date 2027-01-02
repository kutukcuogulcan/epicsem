import LegalPage, { type LegalSection } from "@/components/LegalPage";
import { CONTACT_EMAIL, SITE_NAME, company } from "@/lib/site";

export const metadata = {
  title: "KVKK Aydınlatma Metni — Epicsem",
  description: "6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında Epicsem'in kişisel verileri nasıl işlediğine dair aydınlatma metni.",
  alternates: { canonical: "/kvkk" },
};

const mail = <a href={`mailto:${CONTACT_EMAIL}`} className="text-accent hover:underline">{CONTACT_EMAIL}</a>;

const SECTIONS: LegalSection[] = [
  {
    title: "1. Veri sorumlusu",
    body: (
      <p>
        6698 sayılı Kişisel Verilerin Korunması Kanunu (&quot;KVKK&quot;) uyarınca veri sorumlusu {company("unvan")} ({company("adres")}; {company("mersis")}).
        İletişim: {mail}, KEP: {company("kep")}.
      </p>
    ),
  },
  {
    title: "2. İşlenen kişisel veriler",
    body: (
      <ul className="list-disc space-y-1 pl-5">
        <li>Kimlik ve iletişim: e-posta adresi, (girerseniz) ajans adı.</li>
        <li>Müşteri işlem: projeler, marka ve rakip bilgileri, ölçüm sonuçları, yazılar, paylaşım linkleri ve kullanım sayaçları.</li>
        <li>İşlem güvenliği: şifrenin özeti (şifrenin kendisi saklanmaz), oturum ve misafir çerezleri, kötüye kullanımı önlemek için geçici olarak tutulan IP adresi.</li>
        <li>Paylaşılan rapor ve yazılarda: linkin açılma sayısı ve zamanı, iletişim düğmesi tıklaması, (yazı onayında) müşterinin kararı ve notu.</li>
        <li>Ödeme yapılırsa: fatura bilgileri. Kart bilgileri {SITE_NAME} tarafından saklanmaz, ödeme kuruluşu tarafından işlenir. [NEEDS: ödeme kuruluşu adı]</li>
      </ul>
    ),
  },
  {
    title: "3. İşleme amaçları ve hukuki sebepler",
    body: (
      <>
        <p>Kişisel verileriniz şu amaçlarla işlenir: hesabın oluşturulması ve yönetimi, talep ettiğiniz ölçüm, denetim ve yazı hizmetlerinin sunulması, kullanım kotasının takibi, faturalandırma, hizmet güvenliğinin sağlanması ve yasal yükümlülüklerin yerine getirilmesi.</p>
        <p>Hukuki sebepler (KVKK m.5/2): bir sözleşmenin kurulması veya ifasıyla doğrudan ilgili olması (c), veri sorumlusunun hukuki yükümlülüğü (ç) ve temel hak ve özgürlüklerinize zarar vermemek kaydıyla meşru menfaat (f).</p>
      </>
    ),
  },
  {
    title: "4. Toplama yöntemi",
    body: <p>Veriler, siteye ve uygulamaya girdiğiniz bilgilerden, çerezlerden ve kullandığınız araçların çalışması sırasında elektronik ortamda otomatik yollarla toplanır.</p>,
  },
  {
    title: "5. Aktarım ve yurt dışına aktarım",
    body: (
      <>
        <p>
          Kişisel verileriniz yalnızca hizmetin sunulması için şu tedarikçilere aktarılır: barındırma ve veritabanı (Render, Frankfurt/Almanya), ağ güvenliği (Cloudflare),
          ölçüm ve yazı için yapay zekâ ve veri sağlayıcıları (OpenAI, Anthropic, Google, Perplexity, DeepSeek, xAI, SerpApi, cloro; hangisi etkinse) ve ödeme kuruluşu.
          Bu sağlayıcıların bir kısmı yurt dışında bulunduğundan veriler yurt dışına aktarılabilir.
        </p>
        <p>Yurt dışına aktarım KVKK m.9&apos;daki usullere uygun olarak yapılır. [NEEDS: aktarım dayanağı; ör. Kurul&apos;a bildirilmiş standart sözleşmeler; hukukçu belirlemeli]</p>
        <p>Yetkili kamu kurum ve kuruluşlarına, kanunen zorunlu olduğunda talep üzerine aktarım yapılabilir.</p>
      </>
    ),
  },
  {
    title: "6. Saklama süresi",
    body: <p>Veriler hesabınız açık olduğu sürece saklanır. Hesabı uygulamadan kendiniz silebilirsiniz; silme anında hesaba bağlı veriler kalıcı olarak silinir. Yasal saklama yükümlülüğü olan kayıtlar (ör. fatura) ilgili mevzuattaki süre boyunca tutulur.</p>,
  },
  {
    title: "7. Haklarınız (KVKK m.11)",
    body: (
      <>
        <p>
          Kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme, işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme,
          yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme, eksik veya yanlış işlenmişse düzeltilmesini, KVKK m.7 çerçevesinde silinmesini veya yok edilmesini
          ve bu işlemlerin aktarıldığı üçüncü kişilere bildirilmesini isteme, münhasıran otomatik sistemlerle analiz edilmesi sonucu aleyhinize bir sonuç çıkmasına itiraz etme
          ve kanuna aykırı işleme sebebiyle zarara uğramanız hâlinde zararın giderilmesini talep etme haklarına sahipsiniz.
        </p>
        <p>Başvurularınızı {mail} adresine ya da {company("adres")} adresine yazılı olarak iletebilirsiniz. Başvurular en geç 30 gün içinde ücretsiz sonuçlandırılır.</p>
      </>
    ),
  },
];

export default function KvkkPage() {
  return <LegalPage title="KVKK Aydınlatma Metni" sections={SECTIONS} />;
}
