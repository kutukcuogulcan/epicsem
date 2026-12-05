import Link from "next/link";
import BrowserFrame from "@/components/BrowserFrame";
import Reveal from "@/components/marketing/Reveal";
import EngineMarquee from "@/components/marketing/EngineMarquee";
import AiAnswerDemo from "@/components/marketing/AiAnswerDemo";
import HeroDashboardPreview from "@/components/marketing/HeroDashboardPreview";
import HeroUrlForm from "@/components/marketing/HeroUrlForm";
import FeatureSteps from "@/components/FeatureSteps";
import FAQSection from "@/components/FAQSection";
import FeatureCTA from "@/components/FeatureCTA";

const CHECK_ICON = (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
    <path d="M2.5 6.5L4.5 8.5L9.5 3.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Deep-dive sections for the two flagship products — alternating image/text sides,
// each visual a REAL screenshot of this app's own live results (see BrowserFrame),
// never a fabricated dashboard mockup.
const SHOWCASES = [
  {
    eyebrow: "SEO + AXO AUDIT",
    title: "Google'da neyin eksik olduğunu, AI botlarının erişip erişemediğini gör",
    points: [
      "Title/meta, başlıklar, structured data, robots.txt & sitemap kontrolü",
      "GPTBot, ClaudeBot, PerplexityBot gibi AI crawler'ların sayfaya erişip erişemediği",
      "Bulgulardan otomatik, kopyala-yapıştıra hazır bir Claude Code fix prompt'u",
    ],
    cta: { href: "/audit", label: "Ücretsiz denetim yap" },
    image: { src: "/screenshots/audit-scores.png", alt: "Epicsem SEO + AXO Audit sonuç ekranı — gerçek skorlar", path: "epicsem.app/audit", width: 1400, height: 228 },
    imageSide: "left" as const,
  },
  {
    eyebrow: "GEO/AEO VISIBILITY",
    title: "Markan AI'ya soru sorulduğunda gerçekten anılıyor mu?",
    points: [
      "ChatGPT, Claude ve Gemini'ye aynı sorular her hafta kelimesi kelimesine gönderilir",
      "Marka-bilinen (\"X güvenilir mi?\") ve keşif (\"en iyi ... hangisi?\") ayrı ölçülür",
      "Türkçe ve İngilizce promptları ayrı test et — sonuç dile göre değişebiliyor",
    ],
    cta: { href: "/geo", label: "GEO testini başlat" },
    image: { src: "/screenshots/geo-visibility-stats.png", alt: "Epicsem GEO/AEO Visibility sonuç ekranı — gerçek görünürlük skoru", path: "epicsem.app/geo", width: 1400, height: 171 },
    imageSide: "right" as const,
  },
];

const GROUPS = [
  {
    title: "Analiz & Test",
    description: "Bir sayfanın teknik olarak sağlam olup olmadığını ve AI motorlarında gerçekten görünüp görünmediğini ölç.",
    tone: "text-accent",
    items: [
      { label: "SEO + AXO Audit", href: "/audit", body: "Title/meta, başlıklar, structured data, robots.txt & sitemap — ve GPTBot, ClaudeBot, PerplexityBot gibi AI crawler'ların sayfaya erişip erişemediği.", landingHref: "/features/seo-axo-audit" },
      { label: "GEO/AEO Visibility", href: "/geo", body: "ChatGPT, Claude ve Gemini'ye gerçek sorular gönder; marka anılıyor mu, rakiplere göre nerede, hangi kaynaklar referans gösteriliyor gör — Türkçe ve İngilizce promptları ayrı test edebilirsin.", landingHref: "/features/geo-visibility" },
      { label: "Article Writer", href: "/article-writer", body: "Tek bir sayfayı derinlemesine denetler — title, meta, canonical, alt text, internal link fırsatları, FAQ/Article schema — ve bulunan boşluklara göre somut makale önerileri üretir." },
    ],
  },
  {
    title: "Otomasyon",
    description: "Bir kere kur, arkasında çalışsın — elle kontrol etmene gerek kalmasın.",
    tone: "text-warn-ink",
    items: [
      { label: "AXO Monitoring", href: "/monitor", body: "Kritik sayfaları zamanla izler, daha önce izinli olan bir AI crawler robots.txt'te engellenirse Slack'e anında haber verir.", landingHref: "/features/axo-monitoring" },
      { label: "Autoblog", href: "/campaigns", body: "Anahtar kelime listesi, RSS beslemesi ya da GEO'da kaybedilen sorulardan günlük/haftalık/aylık otomatik taslak makale üretir — hiçbir şey kendiliğinden yayınlanmaz." },
      { label: "Site Taraması", href: "/import", body: "Sadece adresi yaz; tüm siteyi tarayıp eksik meta/başlık, kırık link ve thin content sorunlarını tek panoda gör.", landingHref: "/features/bulk-import" },
      { label: "Content Studio", href: "/content", body: "Kaybedilen promptları somut başlık/FAQ önerilerine çevirir, taslağı WordPress veya Shopify'a yayınlar.", landingHref: "/features/content-studio" },
      { label: "Yerel İşletme (GBP)", href: "/local", body: "Google Business Profile gönderisi ve müşteri yorumlarına yanıt taslağı üretir — kopyala, yapıştır, sen onayla." },
    ],
  },
  {
    title: "Yönetim",
    description: "Birden fazla müşteri yönetiyorsan, her birinin markasını bir kere kaydet, her yerde tekrar kullan.",
    tone: "text-seo-ink",
    items: [
      { label: "Clients", href: "/clients", body: "Her müşterinin marka/rakip bilgisini kaydet, audit/GEO koşularında tekrar kullan, kendi ajans adınla PDF rapor indir.", landingHref: "/features/clients" },
      { label: "Paylaşılan rapor", href: "/geo/rapor", body: "Müşterine giriş gerektirmeyen rapor linki gönder; PDF ya da Markdown olarak indir." },
    ],
  },
];

const STEPS = [
  {
    n: "1",
    title: "Siteni yaz, sorular hazır gelsin",
    body: "Site taranır; ürünlerinden ve hitap ettiğin müşteri gruplarından, alıcılarının ChatGPT'ye soracağı satın alma soruları çıkarılır. Rakiplerin de bulunur. İstediğini ekle, çıkar.",
  },
  {
    n: "2",
    title: "Aynı soruları her hafta ölç",
    body: "Sorular ChatGPT, Claude ve Gemini'ye kelimesi kelimesine sorulur. Kim öneriliyor, kaçıncı sırada, hangi sayfa kaynak gösteriliyor ve AI markanı nasıl anlatıyor görürsün. Bir rakip seni geçerse uyarı gelir.",
  },
  {
    n: "3",
    title: "Sıradaki işini kanıtıyla al",
    body: "Yazılacak yazılar, sayfalarındaki eksikler (kod asistanına hazır düzeltme metniyle), güncellenmemiş sayfalar ve rakibin olup senin olmadığın liste siteleri: etkisine göre sıralı, tarihli bir plan.",
  },
];

const FAQ = [
  {
    q: "Ücretsiz deneyebilir miyim?",
    a: "Evet. 7 gün ücretsiz dene, kart bilgisi gerekmez. Siteni yazdığında sorular, ilk ölçüm ve yapılacaklar listesi hazırlanır.",
  },
  {
    q: "Sonuçlar gerçek mi, simülasyon mu?",
    a: "Gerçek. Sorular ChatGPT, Claude ve Gemini'ye API üzerinden gönderilir; cevaplar ve gösterilen kaynaklar kaydedilir. Algı ve çekince bulgularının her biri cevaptan alıntıyla gelir; alıntısı cevapta bulunmayan bulgu gösterilmez.",
  },
  {
    q: "Neden tek bir görünürlük puanına güvenmiyorsunuz?",
    a: "Çünkü aynı soru farklı sorulunca cevap değişir. Bu yüzden aynı soruları her hafta kelimesi kelimesine sorar, sonucu soru soru gösterir ve görünürlüğün yanında hata payını yazarız. API cevabı ChatGPT uygulamasında gördüğünden farklı olabilir; tekrarlanan ölçüm bu farkı dengeler.",
  },
  {
    q: "Hangi AI motorlarını ölçüyor?",
    a: "Şu an ChatGPT, Claude ve Gemini.",
  },
  {
    q: "Ajans olarak birden fazla müşteri yönetebilir miyim?",
    a: "Evet. Clients sayfasından her müşterinin marka/rakip bilgisini bir kere kaydedip audit ve GEO testlerinde tekrar tekrar kullanabilirsin.",
  },
  {
    q: "Verilerim nerede saklanıyor?",
    a: "Kendi hesabına bağlı Postgres veritabanında — her koşu (audit, GEO testi) kendi hesabınla ilişkilendirilir, başka kullanıcılar göremez.",
  },
];

export default function Home() {
  return (
    <div className="space-y-28 sm:space-y-32 pb-8">
      {/* HERO — tam genişlik, ızgara + kayan ışıklar, ortalı başlık, URL kutusu, canlı panel önizlemesi */}
      <section className="full-bleed relative -mt-8 overflow-hidden pt-16 sm:pt-20 pb-10">
        <div className="pointer-events-none absolute inset-0 bg-grid fade-mask-b" aria-hidden />
        <div className="pointer-events-none absolute -top-32 left-[8%] h-96 w-96 rounded-full bg-accent/25 blur-3xl animate-blob" aria-hidden />
        <div className="pointer-events-none absolute top-24 right-[6%] h-[28rem] w-[28rem] rounded-full bg-pink-300/25 blur-3xl animate-blob" style={{ animationDelay: "-6s" }} aria-hidden />
        <div className="pointer-events-none absolute top-[30rem] left-1/3 h-96 w-96 rounded-full bg-geo/30 blur-3xl animate-blob" style={{ animationDelay: "-11s" }} aria-hidden />

        <div className="relative mx-auto max-w-6xl px-4 space-y-14">
          <div className="mx-auto max-w-4xl text-center space-y-7">
            <Reveal as="h1" className="hero-title text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.04] text-balance">
              ChatGPT seni mi öneriyor, <span className="text-accent">rakibini mi?</span>
            </Reveal>
            <Reveal delay={120} as="p" className="mx-auto max-w-2xl text-base sm:text-lg text-ink/60">
              Müşterilerinin sorduğu soruları her hafta ChatGPT, Claude ve Gemini&apos;ye sor. Kim öneriliyor, hangi site kaynak
              gösteriliyor gör ve sırada ne yapacağını kanıtıyla al.
            </Reveal>
            <Reveal delay={240}>
              <HeroUrlForm />
            </Reveal>
            <Reveal delay={300} className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-ink/60">
              <span>✓ 7 gün ücretsiz</span>
              <span>✓ Kart bilgisi gerekmez</span>
              <span>✓ Türkçe sorular, Türkiye sonuçları</span>
            </Reveal>
          </div>

          <div className="relative mx-auto max-w-5xl">
            <div className="pointer-events-none absolute -inset-x-12 top-12 bottom-0 rounded-[3rem] bg-gradient-to-r from-accent/30 via-geo/30 to-pink-300/30 blur-3xl" aria-hidden />
            <Reveal variant="tilt" delay={200} className="relative">
              <HeroDashboardPreview />
            </Reveal>
            <span className="absolute -left-10 top-[58%] hidden lg:inline-flex items-center gap-2 rounded-2xl border border-border bg-panel px-4 py-3 text-xs font-bold shadow-xl animate-float" aria-hidden>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-seo/15 text-seo-ink">↑</span>
              ChatGPT&apos;de görünüyorsun
            </span>
            <span className="absolute -right-10 -bottom-6 hidden lg:inline-flex items-center gap-2 rounded-2xl border border-border bg-panel px-4 py-3 text-xs font-bold shadow-xl animate-float" style={{ animationDelay: "1.5s" }} aria-hidden>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-danger/10 text-danger-ink">!</span>
              GPTBot robots.txt&apos;te engelli
            </span>
          </div>

          <Reveal>
            <EngineMarquee />
          </Reveal>
        </div>
      </section>

      <div id="nasil-calisir" className="scroll-mt-24">
        <FeatureSteps
          heading="Nasıl çalışır?"
          subheading="Ölç, anla, yap: her hafta aynı döngü."
          steps={STEPS.map((x) => ({ title: x.title, body: x.body }))}
          note={null}
        />
      </div>

      <AiAnswerDemo
        title="Bir soru, üç motor, tek tablo"
        body="Epicsem aynı soruyu ChatGPT, Claude ve Gemini'ye sorar; markanın hangi cevapta, kaçıncı sırada ve hangi kaynakla geçtiğini yakalar, sonra görünürlük, ses payı ve sıra olarak tek tabloda toplar."
      />

      {/* Gerçek ekran görüntüleriyle iki ana ürün */}
      <section className="space-y-24">
        {SHOWCASES.map((s) => (
          <div key={s.eyebrow} className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            <Reveal variant={s.imageSide === "right" ? "right" : "left"} className={`relative ${s.imageSide === "right" ? "lg:order-2" : ""}`}>
              <div className="pointer-events-none absolute -inset-6 rounded-[2rem] bg-gradient-to-br from-accent/15 via-geo/15 to-pink-300/15 blur-2xl" aria-hidden />
              <div className="relative transition-transform duration-500 hover:-translate-y-1 hover:rotate-[0.4deg]">
                <BrowserFrame {...s.image} />
              </div>
              <p className="relative mt-3 text-center text-xs text-ink/45">Gerçek ekran görüntüsü — bu sitenin kendi sonucu, uydurma veri değil.</p>
            </Reveal>
            <Reveal variant={s.imageSide === "right" ? "left" : "right"} delay={100} className={s.imageSide === "right" ? "lg:order-1" : ""}>
              <span className="pill-outline bg-accent/5">{s.eyebrow}</span>
              <h2 className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">{s.title}</h2>
              <ul className="mt-6 space-y-3.5">
                {s.points.map((p, i) => (
                  <Reveal as="li" key={p} delay={150 + i * 90} className="flex items-start gap-3 text-sm text-ink/70">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-white">{CHECK_ICON}</span>
                    {p}
                  </Reveal>
                ))}
              </ul>
              <Link
                href={s.cta.href}
                className="group mt-7 inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm font-bold text-white shadow-lg shadow-accent/25 transition-all hover:-translate-y-0.5"
              >
                {s.cta.label}
                <span className="transition-transform group-hover:translate-x-1" aria-hidden>→</span>
              </Link>
            </Reveal>
          </div>
        ))}
      </section>

      {/* Tek panel, üç iş — bento */}
      <section id="tum-araclar" className="space-y-10 scroll-mt-24">
        <Reveal className="mx-auto max-w-2xl text-center space-y-3">
          <span className="pill-outline bg-accent/5">TÜM ARAÇLAR</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Tek panel, üç iş</h2>
          <p className="text-ink/60">Denetim, otomasyon ve müşteri yönetimi — hepsi aynı yerde, birbirinin verisini kullanarak.</p>
        </Reveal>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {GROUPS.map((group, gi) => (
            <Reveal
              key={group.title}
              variant="scale"
              delay={gi * 110}
              spotlight
              className="rounded-3xl border border-border bg-panel p-6 space-y-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-accent/10"
            >
              <div>
                <div className={`inline-flex items-center gap-1.5 text-xs font-bold tracking-wide uppercase ${group.tone}`}>
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  {group.title}
                </div>
                <p className="mt-1.5 text-sm text-ink/60">{group.description}</p>
              </div>
              <div className="space-y-1 pt-2 border-t border-border">
                {group.items.map((item) => (
                  <div key={item.label} className="group/item -mx-2 rounded-xl px-2 py-2.5 transition-colors hover:bg-muted/70">
                    <Link href={item.href} className="block">
                      <div className="flex items-center justify-between text-sm font-semibold group-hover/item:text-accent transition-colors">
                        {item.label}
                        <span className="text-ink/20 transition-all group-hover/item:translate-x-1 group-hover/item:text-accent">→</span>
                      </div>
                      <p className="mt-0.5 text-xs text-ink/60">{item.body}</p>
                    </Link>
                    {"landingHref" in item && item.landingHref && (
                      <Link href={item.landingHref} className="mt-1 inline-block text-xs font-semibold text-accent hover:underline">
                        Örnekle gör →
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <FAQSection items={FAQ} />

      <FeatureCTA
        title="ChatGPT seni mi öneriyor, rakibini mi? Bu hafta öğren."
        body="Siteni yaz; sorular, ilk ölçüm ve yapılacaklar listesi hazırlansın. 7 gün ücretsiz, kart bilgisi gerekmez."
        cta={{ href: "/onboarding", label: "Ücretsiz başla" }}
      />
    </div>
  );
}
