import LegalPage, { type LegalSection } from "@/components/LegalPage";
import { CONTACT_EMAIL, SITE_NAME, SITE_URL, company } from "@/lib/site";

export const metadata = {
  title: "Mesafeli Satış Sözleşmesi, Cayma ve İade — Epicsem",
  description: "Epicsem aboneliklerinde ön bilgilendirme, mesafeli satış sözleşmesi, cayma hakkı ve iade koşulları.",
};

const SECTIONS: LegalSection[] = [
  {
    title: "1. Taraflar",
    body: (
      <>
        <p>
          <strong>Satıcı:</strong> {company("unvan")}, {company("adres")}, vergi: {company("vergi")}, MERSİS: {company("mersis")}, telefon: {company("telefon")},
          e-posta: {CONTACT_EMAIL}, KEP: {company("kep")}.
        </p>
        <p><strong>Alıcı:</strong> {SITE_NAME} hesabıyla abonelik satın alan gerçek veya tüzel kişi; bilgileri ödeme sırasında girdiği bilgilerdir.</p>
      </>
    ),
  },
  {
    title: "2. Konu ve hizmetin nitelikleri",
    body: (
      <p>
        Sözleşmenin konusu, alıcının {SITE_URL} üzerinden seçtiği abonelik planı kapsamında {SITE_NAME} yazılım hizmetine (yapay zekâ görünürlük ölçümü, site denetimi,
        içerik araçları) elektronik ortamda erişimdir. Planların kapsamı, kullanım sınırları ve fiyatları (KDV dahil) <a href="/pricing" className="text-accent hover:underline">fiyatlar sayfasında</a> ve
        ödeme adımında gösterilir. [NEEDS: kesinleşmiş plan fiyatları ve KDV bilgisi]
      </p>
    ),
  },
  {
    title: "3. Ödeme, süre ve yenileme",
    body: (
      <p>
        Ödeme, ödeme kuruluşu aracılığıyla kredi/banka kartıyla alınır. [NEEDS: ödeme kuruluşu adı] Abonelik seçilen dönem (aylık/yıllık) boyunca geçerlidir ve
        alıcı iptal etmedikçe dönem sonunda aynı koşullarla yenilenir; yenilemeden önce fiyat değişikliği olursa alıcıya önceden bildirilir. [NEEDS: yenileme ve bildirim süresi kararı]
      </p>
    ),
  },
  {
    title: "4. İfa",
    body: <p>Hizmet, ödemenin onaylanmasıyla birlikte alıcının hesabında anında kullanıma açılır. Fiziksel teslimat yoktur.</p>,
  },
  {
    title: "5. Cayma hakkı",
    body: (
      <>
        <p>
          Mesafeli Sözleşmeler Yönetmeliği m.15/1-(ğ) uyarınca, elektronik ortamda anında ifa edilen hizmetler ve tüketiciye anında teslim edilen gayrimaddi mallarda
          cayma hakkı kullanılamaz. Alıcı, ödeme adımında hizmetin hemen başlamasını onaylayarak bu durumu kabul eder. [NEEDS: ödeme adımına bu onay kutusunun eklenmesi; hukukçu onayı]
        </p>
        <p>Bu istisna, alıcının tacir olduğu (ticari amaçla satın aldığı) durumlarda zaten tüketici hükümleri uygulanmadığından ayrıca geçerlidir.</p>
      </>
    ),
  },
  {
    title: "6. İptal ve iade",
    body: (
      <>
        <p>Alıcı aboneliğini dilediği zaman iptal edebilir; iptal, ödenmiş dönemin sonunda geçerli olur ve dönem sonuna kadar hizmet kullanılmaya devam eder.</p>
        <p>
          Hizmetin teknik bir arıza nedeniyle sunulamadığı durumlarda kullanılamayan süreye karşılık gelen tutar iade edilir. Bunun dışında kısmi dönem iadesi yapılmaz.
          [NEEDS: iade politikası kararı; ör. ilk ödemede 14 gün koşulsuz iade verilecekse buraya yazılmalı] İade talepleri {CONTACT_EMAIL} adresine iletilir; onaylanan iadeler
          ödemenin yapıldığı karta, ödeme kuruluşunun süreleri içinde yapılır.
        </p>
      </>
    ),
  },
  {
    title: "7. Uyuşmazlıklar",
    body: (
      <p>
        Tüketici işlemlerinde, Ticaret Bakanlığınca her yıl ilan edilen parasal sınırlar dahilinde alıcının yerleşim yerindeki Tüketici Hakem Heyetleri, bu sınırları aşan
        uyuşmazlıklarda Tüketici Mahkemeleri yetkilidir. Diğer hâllerde {company("adres")} mahkemeleri ve icra daireleri yetkilidir. [NEEDS: yetkili mahkeme şehri]
      </p>
    ),
  },
  {
    title: "8. Yürürlük",
    body: <p>Alıcı, ödeme adımında bu sözleşmeyi ve ön bilgilendirmeyi okuyup onayladığını kabul eder; sözleşme ödemenin onaylanmasıyla yürürlüğe girer. Kişisel verilerin işlenmesi hakkında <a href="/kvkk" className="text-accent hover:underline">KVKK Aydınlatma Metni</a> geçerlidir.</p>,
  },
];

export default function DistanceSalesPage() {
  return <LegalPage title="Mesafeli Satış Sözleşmesi, Cayma ve İade" sections={SECTIONS} />;
}
