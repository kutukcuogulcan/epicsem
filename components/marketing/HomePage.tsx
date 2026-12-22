import Link from "next/link";
import { speedReady } from "@/lib/tool-guides";
import { publishedArticles } from "@/lib/articles";
import ToolDirectory from "@/components/ToolDirectory";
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
const SHOWCASES_TR = [
  {
    eyebrow: "SİTE DENETİMİ",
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
    eyebrow: "AI GÖRÜNÜRLÜĞÜ",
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

// Ana sayfadaki "Ücretsiz araçlar" şeridi (kayıt gerektirmeyen sayfalar).
const FREE_TOOLS = [
  { href: "/ucretsiz-sira-bulucu", tag: "Google", title: "Sıra bulucu", body: "Siten bir kelimede Google Türkiye'de kaçıncı sırada; ilk 10 rakip ve AI özeti." },
  { href: "/ucretsiz-meta-kontrol", tag: "Teknik SEO", title: "Meta etiket kontrolü", body: "Title, açıklama, canonical, H1, Open Graph ve şema; Google önizlemesiyle." },
  { href: "/ucretsiz-site-hizi", tag: "Teknik SEO", title: "Site hızı testi", body: "Mobil ve masaüstü hız puanı, Core Web Vitals ve sayfayı yavaşlatan nedenler." },
  { href: "/ai-gorunurluk-testi", tag: "AI", title: "AI görünürlük testi", body: "Siten ChatGPT ve Gemini'de kaynak gösterilmeye hazır mı; 30 saniyede puan." },
  { href: "/ucretsiz-robots-kontrol", tag: "AI", title: "AI botu kontrolü", body: "robots.txt ChatGPT, Claude, Perplexity ve Google botlarını engelliyor mu; düzeltme satırlarıyla." },
];

const GROUPS_TR = [
  {
    title: "Analiz",
    description: "AI cevaplarında ve Google'da nerede durduğunu ölç; sitenin teknik olarak hazır olup olmadığını gör.",
    tone: "text-accent",
    items: [
      { label: "GEO Görünürlük", href: "/geo", body: "Alıcılarının sorduğu soruları her hafta ChatGPT, Claude ve Gemini'ye sor: anılıyor musun, kaçıncı sıradasın, hangi kaynaklar gösteriliyor, rakip seni geçti mi.", landingHref: "/features/geo-visibility" },
      { label: "Google AI Özeti", href: "/google-ai", body: "Takip ettiğin kelimelerde Google'ın en üstteki AI özeti çıkıyor mu, markan geçiyor mu, siten kaynak mı, rakip kim; yanında klasik Google sıran." },
      { label: "AI Trafiği", href: "/ai-traffic", body: "ChatGPT, Perplexity, Gemini ve Copilot'tan sitene kaç ziyaretçi geliyor, hangi sayfalara giriyor, ne kadarı dönüşüyor (Google Analytics 4 ve Search Console)." },
      { label: "Site Denetimi", href: "/audit", body: "Tek sayfa ya da bütün site: SEO, AI botlarının erişimi, doğrudan cevap, SSS şeması, yazar ve tarih; her eksik için hazır düzeltme.", landingHref: "/features/seo-axo-audit" },
      { label: "Sayfa İzleme", href: "/monitor", body: "Önemli sayfalarını izler; bir AI botu engellenirse ya da sayfa bozulursa haber verir.", landingHref: "/features/axo-monitoring" },
    ],
  },
  {
    title: "İçerik",
    description: "AI'ın seni anmadığı sorulara cevap veren yazıları planla, yaz ve yayınla.",
    tone: "text-warn-ink",
    items: [
      { label: "Yazılar ve Takvim", href: "/content", body: "Kaybettiğin sorulardan yazı planı, editör, Autoblog ile düzenli taslak ve WordPress, Shopify ya da Webhook ile yayın; hiçbir şey sen onaylamadan yayınlanmaz.", landingHref: "/features/content-studio" },
      { label: "Anahtar Kelime Planlayıcı", href: "/keywords", body: "Google'ın gerçek arama önerilerinden yüzlerce soru ve uzun kuyruklu kelime; niyete ve konu kümelerine göre ayrılmış." },
      { label: "Sayfa Analizi", href: "/article-writer", body: "Tek bir sayfayı derinlemesine inceler ve AI'ın alıntılayacağı hale getirmek için somut öneriler verir." },
    ],
  },
  {
    title: "Otorite ve yönetim",
    description: "AI'ın güvendiği sitelerde yer al; müşterilerini ve raporlarını tek yerden yönet.",
    tone: "text-seo-ink",
    items: [
      { label: "Backlinkler", href: "/backlinks", body: "Sana link veren siteler ve AI'ın kaynak gösterip rakibin olduğu ama senin olmadığın sayfalar: en değerli link ve anılma fırsatları." },
      { label: "Müşteriler", href: "/clients", body: "Her müşterinin marka ve rakip bilgisini bir kez kaydet, her yerde kullan; kendi ajans adınla rapor indir.", landingHref: "/features/clients" },
      { label: "Paylaşılan rapor", href: "/geo/rapor", body: "Müşterine giriş gerektirmeyen rapor linki gönder; PDF ya da Markdown olarak indir." },
    ],
  },
];

const STEPS_TR = [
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

const FAQ_TR = [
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


const SHOWCASES_EN: typeof SHOWCASES_TR = [
  {
    eyebrow: "SEO + AXO AUDIT",
    title: "See what's missing for Google and whether AI bots can reach you",
    points: [
      "Title/meta, headings, structured data, robots.txt and sitemap checks",
      "Whether AI crawlers like GPTBot, ClaudeBot and PerplexityBot can access the page",
      "A copy-paste fix prompt for your coding assistant, generated from the findings",
    ],
    cta: { href: "/audit", label: "Run a free audit" },
    image: { src: "/screenshots/audit-scores.png", alt: "Epicsem SEO + AXO Audit results — real scores", path: "epicsem.app/audit", width: 1400, height: 228 },
    imageSide: "left" as const,
  },
  {
    eyebrow: "GEO/AEO VISIBILITY",
    title: "Does AI actually mention your brand when buyers ask?",
    points: [
      "The same questions go to ChatGPT, Claude and Gemini, word for word, every week",
      "Branded (\"is X reliable?\") and discovery (\"what's the best…?\") questions are measured separately",
      "Test Turkish and English questions separately — answers change with the language",
    ],
    cta: { href: "/geo", label: "Start a GEO test" },
    image: { src: "/screenshots/geo-visibility-stats.png", alt: "Epicsem GEO/AEO Visibility results — real visibility score", path: "epicsem.app/geo", width: 1400, height: 171 },
    imageSide: "right" as const,
  },
];

const GROUPS_EN: typeof GROUPS_TR = [
  {
    title: "Analyze",
    description: "See where you stand in AI answers and on Google, and whether your site is technically ready.",
    tone: "text-accent",
    items: [
      { label: "GEO Visibility", href: "/geo", body: "Ask ChatGPT, Claude and Gemini your buyers' questions every week: are you mentioned, in what position, which sources are cited, did a competitor overtake you.", landingHref: "/features/geo-visibility" },
      { label: "Google AI Overviews", href: "/google-ai", body: "For the keywords you track: does Google show an AI Overview, is your brand in it, is your site cited, who else is; plus your classic Google rank." },
      { label: "AI Traffic", href: "/ai-traffic", body: "How many visitors ChatGPT, Perplexity, Gemini and Copilot send you, which pages they land on and how many convert (Google Analytics 4 and Search Console)." },
      { label: "Site Audit", href: "/audit", body: "One page or the whole site: SEO, AI crawler access, direct answers, FAQ schema, author and date; a ready fix for every gap.", landingHref: "/features/seo-axo-audit" },
      { label: "Page Monitoring", href: "/monitor", body: "Watches your key pages and alerts you when an AI crawler gets blocked or a page breaks.", landingHref: "/features/axo-monitoring" },
    ],
  },
  {
    title: "Content",
    description: "Plan, write and publish the articles that answer the questions AI doesn't mention you for.",
    tone: "text-warn-ink",
    items: [
      { label: "Articles and calendar", href: "/content", body: "An article plan from the questions you lose, an editor, scheduled drafts with Autoblog, and publishing to WordPress, Shopify or a webhook; nothing goes live without your approval.", landingHref: "/features/content-studio" },
      { label: "Keyword Planner", href: "/keywords", body: "Hundreds of questions and long-tail keywords from Google's real search suggestions, split by intent and topic cluster." },
      { label: "Page Analysis", href: "/article-writer", body: "Reviews one page in depth and gives concrete changes that make it quotable by AI." },
    ],
  },
  {
    title: "Authority and management",
    description: "Get onto the sites AI trusts; manage clients and reports in one place.",
    tone: "text-seo-ink",
    items: [
      { label: "Backlinks", href: "/backlinks", body: "Sites linking to you, and pages AI cites where competitors appear but you don't: your most valuable link and mention opportunities." },
      { label: "Clients", href: "/clients", body: "Save each client's brand and competitors once and reuse them everywhere; download reports under your agency's name.", landingHref: "/features/clients" },
      { label: "Shared report", href: "/geo/rapor", body: "Send your client a report link that needs no login; download it as PDF or Markdown." },
    ],
  },
];

const STEPS_EN: typeof STEPS_TR = [
  { n: "1", title: "Enter your site, get your questions", body: "We crawl your site and turn your products and the customer groups you serve into the buying questions people ask ChatGPT. Your competitors are found too. Add or remove whatever you like." },
  { n: "2", title: "Measure the same questions every week", body: "The questions go to ChatGPT, Claude and Gemini word for word. See who gets recommended, in what position, which page is cited and how AI describes your brand. Get an alert when a competitor overtakes you." },
  { n: "3", title: "Get your next move, with evidence", body: "Articles to write, gaps on your pages (with a ready fix prompt for your coding assistant), stale pages, and list sites where competitors appear but you don't: a dated plan, ranked by impact." },
];

const FAQ_EN: typeof FAQ_TR = [
  { q: "Can I try it for free?", a: "Yes. Try it free for 7 days, no credit card needed. Enter your site and you get your questions, a first measurement and a to-do list." },
  { q: "Are the results real or simulated?", a: "Real. Questions are sent to ChatGPT, Claude and Gemini through their APIs; answers and cited sources are stored. Every perception finding comes with a quote from the answer; a finding whose quote isn't in the answer is not shown." },
  { q: "Why not trust a single visibility score?", a: "Because the same question phrased differently gets a different answer. So we ask the same questions word for word every week, show results question by question, and show the margin of error next to visibility. The API answer can differ from what you see in the ChatGPT app; repeated measurement evens that out." },
  { q: "Which AI engines do you measure?", a: "ChatGPT, Claude and Gemini today." },
  { q: "Can an agency manage several clients?", a: "Yes. Save each client's brand and competitors once on the Clients page and reuse them in every audit and GEO test." },
  { q: "Where is my data stored?", a: "In a Postgres database tied to your account — every run is linked to your account and other users can't see it." },
];

const COPY = {
  tr: {
    showcases: SHOWCASES_TR, groups: GROUPS_TR, steps: STEPS_TR, faq: FAQ_TR,
    h1a: "ChatGPT seni mi öneriyor,", h1b: "rakibini mi?",
    sub: "Epicsem, Google sıralamanı ve AI cevaplarındaki görünürlüğünü ölçen Türkçe bir SEO aracıdır. Müşterilerinin sorularını her hafta ChatGPT, Claude ve Gemini'ye sor; kim öneriliyor, hangi site kaynak gösteriliyor gör.",
    checks: ["7 gün ücretsiz", "Kart bilgisi gerekmez", "Türkçe sorular, Türkiye sonuçları"],
    float1: "ChatGPT'de görünüyorsun", float2: "GPTBot robots.txt'te engelli",
    marquee: "Ölçtüğümüz AI motorları ve katmanlar",
    howH: "Nasıl çalışır?", howSub: "Ölç, anla, yap: her hafta aynı döngü.",
    demoTitle: "Bir soru, üç motor, tek tablo",
    demoBody: "Epicsem aynı soruyu ChatGPT, Claude ve Gemini'ye sorar; markanın hangi cevapta, kaçıncı sırada ve hangi kaynakla geçtiğini yakalar, sonra görünürlük, ses payı ve sıra olarak tek tabloda toplar.",
    shotNote: "Gerçek ekran görüntüsü — bu sitenin kendi sonucu, uydurma veri değil.",
    toolsH: "Tüm SEO ve AI araçları", toolsSub: "Anahtar kelimeden sıra takibine, site denetiminden AI görünürlüğüne: hepsi kategorilere ayrılmış, aynı projenin verisini kullanıyor.", toolsPill: "TÜM ARAÇLAR", example: "Örnekle gör →",
    ctaTitle: "ChatGPT seni mi öneriyor, rakibini mi? Bu hafta öğren.",
    ctaBody: "Siteni yaz; sorular, ilk ölçüm ve yapılacaklar listesi hazırlansın. 7 gün ücretsiz, kart bilgisi gerekmez.",
    ctaLabel: "Ücretsiz başla",
  },
  en: {
    showcases: SHOWCASES_EN, groups: GROUPS_EN, steps: STEPS_EN, faq: FAQ_EN,
    h1a: "Does ChatGPT recommend you,", h1b: "or your competitor?",
    sub: "Epicsem is an SEO and AI visibility tool that tracks your Google rankings and your presence in AI answers. Ask ChatGPT, Claude and Gemini your buyers' questions every week; see who gets recommended and which sites are cited.",
    checks: ["7-day free trial", "No credit card", "Built for Turkish and English questions"],
    float1: "You show up on ChatGPT", float2: "GPTBot blocked in robots.txt",
    marquee: "AI engines and layers we measure",
    howH: "How it works", howSub: "Measure, understand, act: the same loop every week.",
    demoTitle: "One question, three engines, one table",
    demoBody: "Epicsem asks ChatGPT, Claude and Gemini the same question, captures where your brand appears, in what position and with which source, then rolls it up into visibility, share of voice and position.",
    shotNote: "Real screenshot — this site's own result, not made-up data.",
    toolsH: "One panel, three jobs", toolsSub: "Auditing, automation and client management — all in one place, sharing the same data.", toolsPill: "ALL TOOLS", example: "See an example →",
    ctaTitle: "Does ChatGPT recommend you or your competitor? Find out this week.",
    ctaBody: "Enter your site and get your questions, a first measurement and a to-do list. 7-day free trial, no credit card.",
    ctaLabel: "Start free",
  },
};

export default function HomePage({ lang = "tr" }: { lang?: "tr" | "en" }) {
  const t = COPY[lang];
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
            {/* Başlık ve alt başlık animasyonsuz: Reveal JS yüklenene kadar gizler, mobilde LCP'yi ~4 sn geciktiriyordu. */}
            <h1 className="hero-title text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.04] text-balance">
              {t.h1a} <span className="text-accent">{t.h1b}</span>
            </h1>
            <p className="mx-auto max-w-2xl text-base sm:text-lg text-ink/60">
              {t.sub}
            </p>
            <Reveal delay={240}>
              <HeroUrlForm lang={lang} />
            </Reveal>
            <Reveal delay={300} className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-ink/60">
              {t.checks.map((c) => <span key={c}>✓ {c}</span>)}
            </Reveal>
          </div>

          <div className="relative mx-auto max-w-5xl">
            <div className="pointer-events-none absolute -inset-x-12 top-12 bottom-0 rounded-[3rem] bg-gradient-to-r from-accent/30 via-geo/30 to-pink-300/30 blur-3xl" aria-hidden />
            <Reveal variant="tilt" delay={200} className="relative">
              <HeroDashboardPreview lang={lang} />
            </Reveal>
            <span className="absolute -left-10 top-[58%] hidden lg:inline-flex items-center gap-2 rounded-2xl border border-border bg-panel px-4 py-3 text-xs font-bold shadow-xl animate-float" aria-hidden>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-seo/15 text-seo-ink">↑</span>
              {t.float1}
            </span>
            <span className="absolute -right-10 -bottom-6 hidden lg:inline-flex items-center gap-2 rounded-2xl border border-border bg-panel px-4 py-3 text-xs font-bold shadow-xl animate-float" style={{ animationDelay: "1.5s" }} aria-hidden>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-danger/10 text-danger-ink">!</span>
              {t.float2}
            </span>
          </div>

          <Reveal>
            <EngineMarquee title={t.marquee} />
          </Reveal>
        </div>
      </section>

      {lang === "tr" && (
        <section aria-labelledby="ucretsiz-araclar" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="ucretsiz-araclar" className="text-2xl font-extrabold tracking-tight">Ücretsiz araçlar</h2>
              <p className="mt-1 text-sm text-ink/60">Kayıt olmadan, hemen dene.</p>
            </div>
            <div className="flex gap-4">
              <Link href="/rehber" className="text-sm font-semibold text-accent hover:underline">Rehberler →</Link>
              <Link href="/karsilastirma" className="text-sm font-semibold text-accent hover:underline">Rakiplerle karşılaştır →</Link>
            </div>
          </div>
          <div className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 ${speedReady() ? "xl:grid-cols-5" : "xl:grid-cols-4"}`}>
            {FREE_TOOLS.filter((f) => f.href !== "/ucretsiz-site-hizi" || speedReady()).map((f) => (
              <Link key={f.href} href={f.href} className="group rounded-2xl border border-border bg-panel p-5 transition-all hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-lg hover:shadow-accent/10">
                <span className="text-xs font-bold uppercase tracking-wide text-accent">{f.tag}</span>
                <h3 className="mt-1.5 text-base font-bold group-hover:text-accent">{f.title}</h3>
                <p className="mt-1 text-sm text-ink/60">{f.body}</p>
                <span className="mt-3 inline-block text-sm font-semibold text-accent">Dene →</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {lang === "tr" && publishedArticles().length > 0 && (
        <section aria-labelledby="son-yazilar" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 id="son-yazilar" className="text-2xl font-extrabold tracking-tight">Rehberden son yazılar</h2>
            <Link href="/rehber" className="text-sm font-semibold text-accent hover:underline">Tüm rehberler →</Link>
          </div>
          <ul className="grid gap-x-10 border-t border-border sm:grid-cols-2">
            {[...publishedArticles()].sort((a, b) => b.updated.localeCompare(a.updated)).slice(0, 4).map((a) => (
              <li key={a.slug} className="border-b border-border">
                <Link href={`/rehber/${a.slug}`} className="group block py-4">
                  <h3 className="text-base font-bold group-hover:text-accent">{a.title}</h3>
                  <p className="mt-1 text-sm text-ink/60">{a.description}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div id="nasil-calisir" className="scroll-mt-24">
        <FeatureSteps
          heading={t.howH}
          subheading={t.howSub}
          eyebrow={lang === "en" ? "HOW IT WORKS" : undefined}
          stepLabel={lang === "en" ? "Step" : undefined}
          steps={t.steps.map((x) => ({ title: x.title, body: x.body }))}
          note={null}
        />
      </div>

      <AiAnswerDemo
        lang={lang}
        eyebrow={lang === "en" ? "LIVE FLOW" : undefined}
        title={t.demoTitle}
        body={t.demoBody}
      />

      {/* Gerçek ekran görüntüleriyle iki ana ürün */}
      <section className="space-y-24">
        {t.showcases.map((s) => (
          <div key={s.eyebrow} className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            <Reveal variant={s.imageSide === "right" ? "right" : "left"} className={`relative ${s.imageSide === "right" ? "lg:order-2" : ""}`}>
              <div className="pointer-events-none absolute -inset-6 rounded-[2rem] bg-gradient-to-br from-accent/15 via-geo/15 to-pink-300/15 blur-2xl" aria-hidden />
              <div className="relative transition-transform duration-500 hover:-translate-y-1 hover:rotate-[0.4deg]">
                <BrowserFrame {...s.image} />
              </div>
              <p className="relative mt-3 text-center text-xs text-ink/45">{t.shotNote}</p>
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
          <span className="pill-outline bg-accent/5">{t.toolsPill}</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{t.toolsH}</h2>
          <p className="text-ink/60">{t.toolsSub}</p>
        </Reveal>
        {lang === "tr" ? (
          <Reveal>
            <ToolDirectory />
          </Reveal>
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {t.groups.map((group, gi) => (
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
                        {t.example}
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </Reveal>
          ))}
        </div>
        )}
      </section>

      <FAQSection items={t.faq} lang={lang} />

      <FeatureCTA
        title={t.ctaTitle}
        body={t.ctaBody}
        cta={{ href: "/onboarding", label: t.ctaLabel }}
      />
    </div>
  );
}
