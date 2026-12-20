import FAQSection from "@/components/FAQSection";
import FeatureHero from "@/components/FeatureHero";
import FeatureGrid from "@/components/FeatureGrid";
import FeatureCTA from "@/components/FeatureCTA";
import FeatureComparison from "@/components/FeatureComparison";
import FeatureSteps from "@/components/FeatureSteps";
import AiAnswerDemo from "@/components/marketing/AiAnswerDemo";

const COMPARISON = {
  without: {
    title: "Sıfırdan prompt yazarak",
    items: [
      "Her teknik SEO görevi için kendi promptunuzu yazmanız gerekir",
      "AI crawler erişimi gibi konularda nereden başlayacağınızı bilemeyebilirsiniz",
      "Hazır bir şablon yoksa süreç yavaşlar",
      "Gerçek verinizle doldurmak ayrı bir adımdır",
    ],
  },
  withItems: {
    title: "Epicsem Claude Code Prompts ile",
    items: [
      "Kategorilere ayrılmış hazır prompt kütüphanesi",
      "Kopyala, kendi reponuzda çalışan Claude Code'a yapıştır",
      "Hesap açmadan, ücretsiz erişim",
      "Site Denetimi'nin \"Fix with Claude Code\" butonu aynı promptun verinizle dolu halini üretir",
    ],
  },
};

export const metadata = {
  alternates: { canonical: "/features/claude-code-prompts" },
  title: "Ücretsiz Claude Code SEO Prompt Kütüphanesi | Epicsem",
  description:
    "Teknik SEO, AI crawler erişimi, schema ve içerik brief'leri için hazır, ücretsiz Claude Code promptları — hesap gerekmez.",
};

const SCENARIO_STEPS = [
  {
    title: "Kategoriye göre prompt seçilir",
    body: "Kütüphaneden \"AI crawler erişimi\" kategorisindeki bir prompt seçilir.",
  },
  {
    title: "Prompt kopyalanır",
    body: "Prompt metni, hazır şablon olarak kopyalanır — hiçbir hesap gerekmez.",
  },
  {
    title: "Kendi reposunda Claude Code'a yapıştırılır",
    body: "Kullanıcı, kendi site kodunun kök dizininde çalışan Claude Code'a promptu yapıştırır.",
  },
  {
    title: "Genel şablon kendi siteye uygulanır",
    body: "Claude Code kendi dosyalarını okuyup şablonu siteye özel şekilde uygular — Epicsem'in kendi verisi olmadan da kullanılabilir.",
  },
];

const FAQ_ITEMS = [
  {
    q: "Bu promptları nasıl kullanırım?",
    a: "Bir prompt kartındaki metni kopyala, kendi site kodunun/deponun kök dizininde çalışan Claude Code'a (veya shell + dosya erişimi olan başka bir kodlama ajanına) yapıştır — ajan senin gerçek dosyalarını okuyup değişiklik yapar.",
  },
  {
    q: "Neden boş şablon, benim verilerimle doldurulmuş değil?",
    a: "Burası genel amaçlı, herkesin kullanabileceği statik bir şablon kütüphanesi. Kendi gerçek bulgularınla önceden doldurulmuş bir prompt istiyorsan Site Denetimi'ni çalıştır — sonuç sayfasında \"Fix with Claude Code\" butonu var, o senin domainine ve o koşunun gerçek sonuçlarına göre otomatik oluşturulmuş bir prompt üretir.",
  },
  {
    q: "Ücretli mi, hesap açmam gerekiyor mu?",
    a: "Hayır — bu sayfa tamamen ücretsiz ve herkese açık, giriş yapmana veya hesap oluşturmana gerek yok.",
  },
];

const FEATURES = [
  { title: "Tamamen ücretsiz", body: "Hesap açmadan, giriş yapmadan tüm prompt kütüphanesine erişin." },
  { title: "Kategorilere ayrılmış", body: "Teknik SEO, AI crawler erişimi, schema, GEO citation gap'leri ve içerik brief'leri için ayrı kategoriler." },
  { title: "Kendi reponuzda çalışır", body: "Her prompt, Claude Code veya benzer bir kodlama ajanıyla kendi site kodunuzda kullanılmak üzere yazıldı." },
  { title: "Uydurma istatistik yok", body: "Şablonlar, gerçek verinizi siz sağlayacak şekilde tasarlandı — sahte sayı veya iddia içermez." },
  { title: "Gerçek sonuçla önceden dolu versiyon", body: "Site Denetimi'nin \"Fix with Claude Code\" butonu, aynı promptların sizin gerçek verinizle doldurulmuş halini üretir." },
];

export default function ClaudeCodePromptsLandingPage() {
  return (
    <div className="space-y-24 sm:space-y-28 pb-8">
      <FeatureHero
        breadcrumbLabel="Claude Code Prompts"
        eyebrow="CLAUDE CODE KOMUTLARI"
        title={<>Ücretsiz, hesapsız: <span className="text-accent">kendi kodunuzda çalışan</span> SEO prompt kütüphanesi.</>}
        body="Teknik SEO düzeltmelerinden AI crawler erişimine, schema üretiminden içerik brief'lerine kadar — hazır Claude Code promptlarını kopyalayıp kendi sitenizin kodunda çalıştırın. Hesap açmanıza gerek yok."
        primaryCta={{ href: "/prompts", label: "Prompt kütüphanesine git" }}
        secondaryCta={{ href: "/features/seo-axo-audit", label: "Gerçek verilerle dolu prompt için Audit" }}
        image={{ src: "/screenshots/prompts-library.png", alt: "Epicsem Claude Code Prompts — kategoriye ayrılmış prompt kütüphanesi", path: "epicsem.app/prompts", width: 1399, height: 439 }}
      />

      <FeatureComparison without={COMPARISON.without} withItems={COMPARISON.withItems} />

      <AiAnswerDemo />

      <FeatureSteps
        heading="Prompt kütüphanesi nasıl kullanılır?"
        subheading="Seçmekten kendi reponuzda çalıştırmaya, üç adımda"
        steps={SCENARIO_STEPS}
      />

      <FeatureGrid items={FEATURES} />

      <FAQSection items={FAQ_ITEMS} />

      <FeatureCTA
        title="Kütüphaneye şimdi göz atın"
        body="Ücretsiz, hesap açmadan."
        cta={{ href: "/prompts", label: "Promptları gör" }}
      />
    </div>
  );
}
