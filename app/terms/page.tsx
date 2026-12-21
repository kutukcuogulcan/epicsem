import LegalPage from "@/components/LegalPage";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";

export const metadata = {
  title: "Kullanım Şartları — Epicsem",
  description: "Epicsem'i kullanırken geçerli olan şartlar — hizmetin kapsamı, sorumluluklar ve sınırlamalar.",
  alternates: { canonical: "/terms" },
};

const SECTIONS = [
  {
    title: "1. Şartların kabulü",
    body: (
      <p>
        {SITE_NAME}&apos;i kullanarak bu şartları kabul etmiş olursunuz. Kabul etmiyorsanız hizmeti kullanmayın.
      </p>
    ),
  },
  {
    title: "2. Hizmetin tanımı",
    body: (
      <p>
        {SITE_NAME} şu an test aşamasındadır ve tüm özellikleriyle ücretsiz sunulmaktadır. Test süreci bittiğinde
        ücretli planlar devreye girebilir; bu durumda mevcut kullanıcılar önceden bilgilendirilir. Hizmet
        &quot;olduğu gibi&quot; sunulur — kesintisiz veya hatasız çalışacağı garanti edilmez.
      </p>
    ),
  },
  {
    title: "3. Hesabınız",
    body: (
      <p>
        Hesap bilgilerinizin (e-posta, şifre) gizliliğinden ve hesabınız üzerinden yapılan işlemlerden siz
        sorumlusunuz. Hesabınızla ilgili yetkisiz bir kullanım fark ederseniz bize bildirin.
      </p>
    ),
  },
  {
    title: "4. Kabul edilebilir kullanım",
    body: (
      <>
        <p>Şunları yapmamayı kabul edersiniz:</p>
        <p>
          Hizmeti başka bir siteye zarar verecek şekilde (aşırı otomatik istek, kazıma/scraping saldırısı gibi)
          kullanmak; sahibi olmadığınız veya denetleme izniniz olmayan bir domaini kötü niyetle analiz etmek; aylık
          kullanım kotalarını veya rate limit&apos;leri aşmaya çalışan otomatik araçlar kullanmak; hizmeti yasa dışı
          bir amaçla kullanmak.
        </p>
      </>
    ),
  },
  {
    title: "5. Yapay zeka çıktıları hakkında",
    body: (
      <p>
        GEO/AEO testleri, Article Writer ve Content Studio gibi araçlar üçüncü taraf yapay zeka modellerinden
        (OpenAI, Anthropic, Google, Perplexity, DeepSeek, xAI) yanıt alır. Bu yanıtların doğruluğu, güncelliği veya
        eksiksizliği garanti edilmez — üretilen içerik taslakları, schema önerileri ve fix prompt&apos;ları her zaman
        yayınlamadan önce sizin tarafınızdan gözden geçirilmelidir. {SITE_NAME} bu içeriklerin kullanımından doğacak
        sonuçlardan sorumlu tutulamaz.
      </p>
    ),
  },
  {
    title: "6. Fikri mülkiyet",
    body: (
      <p>
        {SITE_NAME}&apos;in kendi arayüzü, kodu ve tasarımı bize aittir. Sizin girdiğiniz veriler (marka bilgisi,
        promptlar, içerik taslakları) size aittir; hizmeti size sağlamak dışında bir amaçla kullanılmaz.
      </p>
    ),
  },
  {
    title: "7. Sorumluluğun sınırlanması",
    body: (
      <p>
        Yasaların izin verdiği azami ölçüde, {SITE_NAME} hizmetin kullanımından veya kullanılamamasından doğan
        dolaylı, arızi veya sonuç niteliğindeki zararlardan sorumlu değildir.
      </p>
    ),
  },
  {
    title: "8. Hesap feshi",
    body: (
      <p>
        Bu şartları ihlal ettiğinizi tespit edersek hesabınızı askıya alabilir veya kapatabiliriz. Siz de
        istediğiniz zaman hesabınızın silinmesini talep edebilirsiniz.
      </p>
    ),
  },
  {
    title: "9. Değişiklikler",
    body: <p>Bu şartlar zaman zaman güncellenebilir; önemli değişikliklerde bu sayfa üzerinden bilgilendirme yapılır.</p>,
  },
  {
    title: "10. İletişim",
    body: (
      <p>
        Sorularınız için: <a href={`mailto:${CONTACT_EMAIL}`} className="text-accent hover:underline">{CONTACT_EMAIL}</a>
      </p>
    ),
  },
];

export default function TermsPage() {
  return <LegalPage title="Kullanım Şartları" sections={SECTIONS} />;
}
