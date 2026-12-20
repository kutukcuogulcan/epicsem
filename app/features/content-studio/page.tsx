import FAQSection from "@/components/FAQSection";
import FeatureHero from "@/components/FeatureHero";
import FeatureGrid from "@/components/FeatureGrid";
import FeatureCTA from "@/components/FeatureCTA";
import FeatureComparison from "@/components/FeatureComparison";
import FeatureSteps from "@/components/FeatureSteps";
import AiAnswerDemo from "@/components/marketing/AiAnswerDemo";

const COMPARISON = {
  without: {
    title: "Elle içerik üretimiyle",
    items: [
      "Her boşluk için ayrı ayrı konu/başlık bulmanız gerekir",
      "Gerçek veri yerine genel bilgiyle yazmak uydurma riski taşır",
      "WordPress veya Shopify'a taslak eklemek ayrı bir adımdır",
      "Hangi promptun hangi sayfayı etkilediğini takip etmek zor",
    ],
  },
  withItems: {
    title: "Epicsem Content Studio ile",
    items: [
      "GEO'da kaybedilen soru direkt yazı konusuna dönüşür",
      "Dayanaksız bilgi [NEEDS: ...] olarak işaretlenir, uydurulmaz",
      "Taslak otomatik WordPress veya Shopify'a gönderilir",
      "Yayınlama her zaman taslak — canlıya alma kararı sizde",
    ],
  },
};

export const metadata = {
  alternates: { canonical: "/features/content-studio" },
  title: "Content Studio — Kaybedilen Sorulardan İçerik | Epicsem",
  description:
    "GEO testinde kaybedilen soruları, gerçek verilere dayanan WordPress taslaklarına dönüştürün — hiçbir istatistik uydurulmaz.",
};

const SCENARIO_STEPS = [
  {
    title: "GEO testi kaybedilen bir soru bulur",
    body: "\"En iyi mobilya markaları hangileri?\" sorusunda AI markanı anmıyor; bu soru yazı konusuna dönüşür.",
  },
  {
    title: "\"Generate article\" tıklanır",
    body: "Brief, Content Studio'ya gönderilir ve taslak otomatik oluşturulur.",
  },
  {
    title: "Uydurma yerine [NEEDS: ...] işaretlenir",
    body: "Modelin dayanak bulamadığı bir istatistik varsa, onu uydurmak yerine açıkça [NEEDS: gerçek rakam] olarak bırakılır.",
  },
  {
    title: "İnsan incelemesi yapılır",
    body: "Taslak, [NEEDS: ...] alanları doldurulup gözden geçirilir.",
  },
  {
    title: "WordPress taslağı olarak yayınlanır",
    body: "\"Publish as WordPress draft\" ile içerik canlıya değil, WordPress'te bir taslak olarak gönderilir — yayına alma kararı kullanıcıya kalır.",
  },
];

const FAQ_ITEMS = [
  {
    q: "İçerik uyduruluyor mu, nereden geliyor?",
    a: "Hayır. Her taslak gerçek bir konuya (GEO'da kaybedilen soru, anahtar kelime ya da verdiğin kaynak URL) ve web'deki doğrulanmış kaynaklara dayanır. Modelin dayanak bulamadığı bir bilgi varsa, onu uydurmak yerine açıkça [NEEDS: ...] şeklinde işaretleyip sana bırakır.",
  },
  {
    q: "Yayınladığımda direkt canlıya mı çıkıyor?",
    a: "Hayır — yayınlama her zaman WordPress'te bir taslak (draft) oluşturur, asla otomatik yayına almaz. İncelemeyi ve yayına alma kararını sen WordPress üzerinden veriyorsun.",
  },
  {
    q: "Birden fazla müşterinin WordPress'ine bağlanabilir miyim?",
    a: "Evet — her müşteri için ayrı bir bağlantı (site adresi, kullanıcı adı, application password) kaydedebilir, taslağı yayınlarken hangi bağlantıyı kullanacağını seçebilirsin.",
  },
  {
    q: "Aylık kaç içerik üretebilirim?",
    a: "Ücretsiz planda ayda 20 içerik üretimi hakkın var. Demo modda (API anahtarı tanımlı değilken) üretim bu kotadan düşmez.",
  },
];

const FEATURES = [
  { title: "Kaybedilen sorudan yazı", body: "Kaybedilen promptlar, doğrudan bir content brief'e ve oradan taslağa dönüşür." },
  { title: "Uydurma yok, [NEEDS: ...] var", body: "Model dayanak bulamadığı bir bilgiyi uydurmaz, açıkça işaretleyip insana bırakır." },
  { title: "WordPress taslağı, asla canlı değil", body: "Yayınlama her zaman bir draft oluşturur — yayına alma kararı her zaman sizde." },
  { title: "Çoklu müşteri WordPress bağlantısı", body: "Her müşteri için ayrı bir WordPress bağlantısı kaydedip taslağı doğru siteye gönderin." },
  { title: "Bağlantı testi", body: "Yayınlamadan önce \"Test connection\" ile WordPress kimlik bilgilerinizi doğrulayın." },
  { title: "Ayda 20 içerik", body: "Ücretsiz planda aylık 20 içerik üretim hakkı — demo modda kotadan düşmez." },
];

export default function ContentStudioLandingPage() {
  return (
    <div className="space-y-24 sm:space-y-28 pb-8">
      <FeatureHero
        breadcrumbLabel="Content Studio"
        eyebrow="YAZILAR VE TAKVİM"
        title={<>Kaybettiğiniz her prompt, <span className="text-accent">yayına hazır bir içerik fikri</span> olabilir.</>}
        body={<>GEO testinin bulduğu &quot;bu sorularda anılmıyorsunuz&quot; sonuçları, Content Studio&apos;da gerçek verilere dayanan bir WordPress veya Shopify taslağına dönüşür — hiçbir istatistik uydurulmaz, dayanaksız bir bilgi varsa açıkça <code>[NEEDS: ...]</code> olarak işaretlenir.</>}
        primaryCta={{ href: "/geo", label: "GEO testinden başlayın" }}
        secondaryCta={{ href: "/content", label: "Content Studio'ya git" }}
        image={{ src: "/screenshots/content-studio-form.png", alt: "Epicsem Content Studio — CMS bağlantı formu", path: "epicsem.app/content", width: 1399, height: 423 }}
      />

      <FeatureComparison without={COMPARISON.without} withItems={COMPARISON.withItems} />

      <AiAnswerDemo />

      <FeatureSteps
        heading="İçerik üretimi nasıl çalışır?"
        subheading="Kaybedilen bir bulgudan yayına hazır taslağa, üç adımda"
        steps={SCENARIO_STEPS}
      />

      <FeatureGrid items={FEATURES} />

      <FAQSection items={FAQ_ITEMS} />

      <FeatureCTA
        title="Bir GEO testi çalıştırıp ilk brief'inizi çıkarın"
        body="Hesap açmadan, ücretsiz test modunda deneyebilirsiniz."
        cta={{ href: "/geo", label: "GEO testini başlat" }}
      />
    </div>
  );
}
