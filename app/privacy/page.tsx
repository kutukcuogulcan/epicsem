import LegalPage from "@/components/LegalPage";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";

export const metadata = {
  title: "Gizlilik Politikası — Epicsem",
  description: "Epicsem'in hangi verileri topladığı, neden topladığı ve üçüncü taraflarla ne zaman paylaştığı.",
  alternates: { canonical: "/privacy" },
};

const SECTIONS = [
  {
    title: "1. Hangi verileri topluyoruz",
    body: (
      <>
        <p>Hesap oluşturduğunuzda: e-posta adresiniz ve şifrenizin hash&apos;i (şifrenizin kendisi hiçbir zaman düz metin olarak saklanmaz).</p>
        <p>
          Araçları kullandığınızda: girdiğiniz marka adı, domain, rakip domainleri, test promptları, denetim/GEO
          sonuçları, içerik taslakları ve müşteri kayıtları (Clients) — bunların hepsi hesabınızla ilişkilendirilerek
          veritabanında saklanır.
        </p>
        <p>Kullanım verisi: hangi aracı ne sıklıkla kullandığınıza dair sayaçlar (aylık kota takibi için).</p>
        <p>
          WordPress/Shopify bağlantısı eklerseniz: girdiğiniz site adresi ve API kimlik bilgileri (uygulama parolası /
          erişim token&apos;ı) — bu bilgiler şifrelenmiş biçimde saklanır ve arayüzde maskelenmiş olarak gösterilir.
        </p>
      </>
    ),
  },
  {
    title: "2. Verilerinizi neden topluyoruz",
    body: (
      <p>
        Yalnızca talep ettiğiniz hizmeti sağlamak için: denetim çalıştırmak, GEO/AEO testlerini yürütmek, önceki
        koşularla karşılaştırma yapabilmeniz için geçmişi saklamak, ve hesabınızın aylık kullanım kotasını takip
        etmek. Verileriniz reklam hedeflemesi için kullanılmaz ve satılmaz — bu sitede reklam yayınlanmaz.
      </p>
    ),
  },
  {
    title: "3. Üçüncü taraflarla paylaşım",
    body: (
      <>
        <p>
          Ölçüm ve yazı araçları çalıştığında girdiğiniz sorular, marka/rakip adları ve taranan sayfa içeriği, o an etkin olan yapay zekâ ve veri
          sağlayıcılarına (OpenAI, Anthropic, Google, Perplexity, DeepSeek, xAI, SerpApi, cloro; hangisi etkinse) yalnızca o isteğe cevap üretmek için
          gönderilir. Bu sağlayıcıların bir kısmı yurt dışındadır; ayrıntı için <a href="/kvkk" className="text-accent hover:underline">KVKK Aydınlatma Metni</a>.
        </p>
        <p>
          Hizmet Render (barındırma ve veritabanı, Frankfurt/Almanya) ve Cloudflare (ağ ve güvenlik) altyapısında çalışır; bu sağlayıcılar verileri
          yalnızca hizmeti sunmak için işler.
        </p>
        <p>
          WordPress/Shopify gibi bir site bağlantısı kaydettiyseniz, içerik o siteye yalnızca siz &quot;Yayınla&quot; dediğinizde ya da onayladığınız ve
          içerik takviminde bir güne planladığınız yazı o gün geldiğinde, <strong>taslak</strong> olarak gönderilir (canlıya çıkmaz).
        </p>
        <p>
          Paylaşım linki oluşturduğunuzda, linke sahip olan herkes o raporu ya da yazıyı görebilir. Linkin kaç kez açıldığı, iletişim düğmelerine
          tıklanması ve (yazı onayında) müşterinin kararı ve notu size gösterilmek üzere kaydedilir; açan kişinin kimliği kaydedilmez.
        </p>
        <p>Verileriniz başka hiçbir üçüncü tarafla paylaşılmaz, kiralanmaz veya satılmaz.</p>
      </>
    ),
  },
  {
    title: "4. Çerezler",
    body: (
      <>
        <p>Yalnızca hizmetin çalışması için gerekli çerezler kullanılır; reklam veya izleme amaçlı üçüncü taraf çerezi kullanılmaz:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Oturum çerezi: giriş yaptığınızda oturumunuzu açık tutar.</li>
          <li>Misafir çerezi: kayıt olmadan denerken çalışmanızı (projeler, testler) bu tarayıcıya bağlar.</li>
          <li>Kaynak çerezi: siteye bir kampanya linkiyle (?ref=) geldiyseniz, kayıt olursanız hangi kaynaktan geldiğinizi saymak için 30 gün tutulur.</li>
          <li>Paylaşım şifresi çerezi: şifreli bir rapor linkini açtığınızda şifreyi tekrar sormamak için.</li>
        </ul>
        <p>Ajans adı, logo ve renk gibi tercihler ayrıca tarayıcınızın yerel deposunda tutulur.</p>
      </>
    ),
  },
  {
    title: "5. Veri saklama süresi",
    body: (
      <p>
        Verileriniz hesabınız aktif olduğu sürece saklanır. Hesabınızı Kullanım sayfasındaki &quot;Hesabı sil&quot;
        bölümünden kendiniz silebilir ya da bizden talep edebilirsiniz; silme anında hesabınıza bağlı tüm veriler
        (projeler, testler, denetim geçmişi, yazılar, kaydedilen müşteriler, bağlantılar) kalıcı olarak silinir.
      </p>
    ),
  },
  {
    title: "6. Haklarınız",
    body: (
      <p>
        Hesabınızla ilişkili verilere erişim, bunların düzeltilmesi veya silinmesi talebinde bulunma hakkına
        sahipsiniz. Bu taleplerinizi aşağıdaki iletişim adresinden iletebilirsiniz.
      </p>
    ),
  },
  {
    title: "7. Veri güvenliği",
    body: (
      <p>
        Şifreler hash&apos;lenerek, CMS erişim bilgileri şifrelenerek saklanır. Yine de internet üzerinden hiçbir
        aktarım veya saklama yönteminin %100 güvenli olduğu garanti edilemez.
      </p>
    ),
  },
  {
    title: "8. Çocukların gizliliği",
    body: <p>Bu hizmet 18 yaş altındaki kişilere yönelik değildir ve bilerek onlardan veri toplanmaz.</p>,
  },
  {
    title: "9. Bu politikadaki değişiklikler",
    body: (
      <p>
        Bu politika zaman zaman güncellenebilir. Önemli değişikliklerde bu sayfa üzerinden bilgilendirme yapılır.
      </p>
    ),
  },
  {
    title: "10. İletişim",
    body: (
      <p>
        Veri gizliliğiyle ilgili sorularınız için: <a href={`mailto:${CONTACT_EMAIL}`} className="text-accent hover:underline">{CONTACT_EMAIL}</a>
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return <LegalPage title="Gizlilik Politikası" sections={SECTIONS} />;
}
