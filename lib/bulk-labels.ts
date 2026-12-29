/** Site taraması sorun kodlarının Türkçe adları ve Screaming Frog sekmelerine benzer grupları. */
export const ISSUE_LABEL: Record<string, string> = {
  "missing-og-image": "Paylaşım görseli (og:image) yok",
  "missing-og-description": "Paylaşım açıklaması (og:description) yok",
  "duplicate-meta-tags": "Aynı head etiketi birden çok kez var",
  "deprecated-html": "Eski (kullanımdan kalkmış) HTML etiketi",
  "low-text-ratio": "Metin oranı çok düşük (kod ağırlıklı sayfa)",
  "missing-expected-schema": "Sayfa tipine uygun şema yok",
  "missing-twitter-card": "Twitter/X kartı yok",
  "no-favicon": "Favicon yok",
  "bad-charset": "Karakter kodlaması UTF-8 değil / yok",
  "placeholder-text": "Örnek metin (lorem ipsum) kalmış",
  "dev-leakage": "Geliştirme adresi sızmış (localhost/staging)",
  "heading-skip": "Başlık sırası atlanıyor (H2→H4)",
  "empty-heading": "Boş başlık etiketi",
  "unsafe-target-blank": "Yeni sekme linkinde noopener yok",
  "meta-refresh": "Meta refresh yönlendirmesi",
  "unrendered-markdown": "İşlenmemiş Markdown görünüyor",
  "dead-end-page": "Çıkmaz sayfa (iç link yok)",
  "url-uppercase": "URL'de büyük harf",
  "url-underscore": "URL'de alt çizgi (_)",
  "url-too-long": "URL çok uzun",
  "missing-security-headers": "Güvenlik başlıkları eksik",
  "no-compression": "Sıkıştırma (gzip/br) kapalı",
  "stale-copyright": "Telif yılı eski",
  "no-organization-schema": "Organization schema yok",
  "no-about-page": "Hakkımızda sayfası bulunamadı",
  "no-contact-page": "İletişim sayfası bulunamadı",
  "no-privacy-page": "Gizlilik / KVKK sayfası bulunamadı",
  "ai-citation-bots-blocked": "AI arama botları engelli (robots.txt)",
  "ai-training-bots-blocked": "AI eğitim botları engelli",
  "no-sitemap-in-robots": "robots.txt'de sitemap yok",
  "snippet-blocked": "Snippet engelli (nosnippet / max-snippet)",
  "nosnippet-heavy": "Metnin çoğu data-nosnippet",
  "no-author": "Yazar bilgisi yok",
  "no-date": "Yayın tarihi yok",
  "future-date": "Gelecek tarihli içerik",
  "schema-name-hidden": "Schema başlığı sayfada görünmüyor",
  "low-citability": "Düşük AI alıntılanabilirlik",
  broken: "Kırık sayfa (4xx/5xx)",
  redirect: "Yönlendirme (3xx)",
  "redirect-chain": "Yönlendirme zinciri",
  "broken-outlinks": "Kırık iç link içeriyor",
  "orphan-page": "Yetim sayfa",
  "deep-page": "Çok derin (4+ tık)",
  "not-in-sitemap": "Sitemap'te yok",
  "missing-title": "Eksik title",
  "title-too-long": "Title çok uzun (60+)",
  "title-too-short": "Title çok kısa (<30)",
  "duplicate-title": "Tekrarlayan title",
  "missing-meta-description": "Eksik meta açıklaması",
  "meta-description-too-long": "Meta çok uzun (160+)",
  "meta-description-too-short": "Meta çok kısa (<70)",
  "duplicate-meta-description": "Tekrarlayan meta",
  "missing-h1": "Eksik H1",
  "multiple-h1": "Birden çok H1",
  "missing-h2": "H2 yok",
  "thin-content": "Yetersiz içerik (<200 kelime)",
  "images-missing-alt": "Alt metni eksik görsel",
  "missing-canonical": "Canonical yok",
  "non-indexable": "İndekslenemez",
  "noindex-tag": "Noindex etiketi",
  "missing-schema": "Schema (yapısal veri) yok",
  "missing-viewport": "Mobil viewport yok",
  "missing-lang": "Dil (lang) etiketi yok",
  "missing-open-graph": "Open Graph yok",
  "mixed-content": "Karışık içerik (http)",
  "slow-response": "Yavaş yanıt (1,5 sn+)",
  "large-page": "Büyük sayfa (500 KB+)",
  "redirect-loop": "Yönlendirme döngüsü",
  "redirect-temporary": "Geçici yönlendirme (302/307)",
  "https-to-http": "HTTPS'ten HTTP'ye yönlendirme",
  "broken-external-links": "Kırık dış link içeriyor",
  "broken-images": "Kırık görsel içeriyor",
  "large-images": "Büyük görsel (100 KB+)",
  "images-no-dimensions": "Boyutsuz görsel (genişlik/yükseklik yok)",
  "empty-anchor": "Boş link metni",
  "generic-anchor": "Anlamsız link metni (tıklayın, devamı…)",
  "nofollow-internal": "Nofollow iç link",
  "too-many-links": "Çok fazla link (150+)",
  "canonical-to-non200": "Canonical kırık/yönlenen adresi gösteriyor",
  "title-equals-h1": "Title ile H1 birebir aynı",
  "near-duplicate": "Neredeyse aynı içerik",
  "noindex-in-sitemap": "Sitemap'te noindex sayfa",
  "noncanonical-in-sitemap": "Sitemap'te canonical olmayan adres",
  "hreflang-invalid": "Geçersiz hreflang dil kodu",
  "hreflang-no-self": "hreflang kendini göstermiyor",
  "hreflang-no-return": "hreflang karşı link eksik",
  "no-https": "Site HTTPS kullanmıyor",
  "no-hsts": "HSTS başlığı yok",
  "http-not-redirected": "HTTP sürümü HTTPS'e yönlenmiyor",
};

/** Kritik (kırmızı) sayılan sorunlar. */
export const CRITICAL_ISSUES = new Set(["ai-citation-bots-blocked", "snippet-blocked", "broken", "broken-outlinks", "missing-title", "noindex-tag", "redirect-chain", "mixed-content", "redirect-loop", "https-to-http", "broken-images", "canonical-to-non200", "no-https", "http-not-redirected"]);

export type Severity = "error" | "warning" | "notice";

/** Ahrefs/Semrush Site Audit mantığı: Hata = sıralamayı doğrudan bozar, Uyarı = düzeltilmeli, Bildirim = bilgi. */
export const ISSUE_SEVERITY: Record<string, Severity> = {
  "missing-og-image": "warning",
  "missing-og-description": "notice",
  "duplicate-meta-tags": "warning",
  "deprecated-html": "notice",
  "low-text-ratio": "notice",
  "missing-expected-schema": "warning",
  "missing-twitter-card": "notice",
  "no-favicon": "notice",
  "bad-charset": "notice",
  "placeholder-text": "warning",
  "dev-leakage": "warning",
  "heading-skip": "notice",
  "empty-heading": "notice",
  "unsafe-target-blank": "notice",
  "meta-refresh": "warning",
  "unrendered-markdown": "warning",
  "dead-end-page": "notice",
  "url-uppercase": "notice",
  "url-underscore": "notice",
  "url-too-long": "notice",
  "missing-security-headers": "notice",
  "no-compression": "warning",
  "stale-copyright": "notice",
  "no-organization-schema": "notice",
  "no-about-page": "notice",
  "no-contact-page": "notice",
  "no-privacy-page": "notice",
  "ai-citation-bots-blocked": "error",
  "ai-training-bots-blocked": "notice",
  "no-sitemap-in-robots": "notice",
  "snippet-blocked": "error",
  "nosnippet-heavy": "warning",
  "no-author": "notice",
  "no-date": "notice",
  "future-date": "warning",
  "schema-name-hidden": "notice",
  "low-citability": "warning",
  broken: "error",
  "broken-outlinks": "error",
  "redirect-chain": "error",
  "missing-title": "error",
  "duplicate-title": "error",
  "duplicate-meta-description": "error",
  "mixed-content": "error",
  "missing-meta-description": "warning",
  "title-too-long": "warning",
  "title-too-short": "warning",
  "meta-description-too-long": "warning",
  "meta-description-too-short": "warning",
  "missing-h1": "warning",
  "multiple-h1": "warning",
  "thin-content": "warning",
  "images-missing-alt": "warning",
  "missing-canonical": "warning",
  "missing-viewport": "warning",
  "slow-response": "warning",
  "large-page": "warning",
  "orphan-page": "warning",
  redirect: "notice",
  "non-indexable": "notice",
  "noindex-tag": "notice",
  "deep-page": "notice",
  "missing-h2": "notice",
  "missing-schema": "notice",
  "missing-lang": "notice",
  "missing-open-graph": "notice",
  "not-in-sitemap": "notice",
  "redirect-loop": "error",
  "redirect-temporary": "warning",
  "https-to-http": "error",
  "broken-external-links": "warning",
  "broken-images": "error",
  "large-images": "warning",
  "images-no-dimensions": "notice",
  "empty-anchor": "warning",
  "generic-anchor": "notice",
  "nofollow-internal": "notice",
  "too-many-links": "notice",
  "canonical-to-non200": "error",
  "title-equals-h1": "notice",
  "near-duplicate": "warning",
  "noindex-in-sitemap": "warning",
  "noncanonical-in-sitemap": "warning",
  "hreflang-invalid": "warning",
  "hreflang-no-self": "notice",
  "hreflang-no-return": "warning",
  "no-https": "error",
  "no-hsts": "notice",
  "http-not-redirected": "error",
};

export const SEVERITY_LABEL: Record<Severity, string> = { error: "Hata", warning: "Uyarı", notice: "Bildirim" };

export type Impact = "yüksek" | "orta" | "düşük";
export type Effort = "kolay" | "orta" | "zor";

export interface IssueInfo {
  /** Sorun nedir — sade dille. */
  what: string;
  /** Neden önemli — SEO / AI görünürlüğüne etkisi. */
  why: string;
  /** Nasıl çözülür — sırayla yapılacak adımlar. */
  steps: string[];
  /** Kopyalanabilir örnek (HTML/kod), varsa. */
  example?: string;
  impact: Impact;
  effort: Effort;
}

/** Her sorun için Ahrefs/Semrush'taki "About this issue / How to fix" karşılığı. */
export const ISSUE_INFO: Record<string, IssueInfo> = {
  "missing-og-description": {
    what: "Sayfada og:title var ama og:description yok.",
    why: "Link paylaşıldığında kartta açıklama çıkmaz ya da platform rastgele bir metin seçer; tıklanma düşer.",
    steps: ["Meta açıklamayla aynı ya da benzer 1-2 cümlelik og:description ekleyin.", "200 karakteri geçmeyin."],
    example: '<meta property="og:description" content="Sayfanın ne sunduğunu anlatan kısa cümle." />',
    impact: "düşük",
    effort: "kolay",
  },
  "duplicate-meta-tags": {
    what: "title, description, canonical, robots, viewport ya da og:title etiketlerinden biri head içinde birden çok kez tanımlanmış.",
    why: "Arama motoru ve AI tarayıcıları hangisini kullanacağını tahmin eder; çoğu zaman yanlış olanı seçer. Canonical ya da robots tekrarında sayfa yanlış indekslenebilir.",
    steps: ["Tekrarlayan etiketi hangi eklentinin ya da şablonun bastığını bulun (genelde iki SEO eklentisi aynı anda çalışıyor).", "Birini kapatın; her etiketten tek bir tane kalsın."],
    impact: "orta",
    effort: "kolay",
  },
  "deprecated-html": {
    what: "Sayfada <font>, <center>, <marquee> gibi HTML5'te kaldırılmış etiketler var.",
    why: "Tarayıcılar hâlâ gösterir ama erişilebilirlik ve mobil görünüm bozulabilir; eski şablon işaretidir.",
    steps: ["Etiketi CSS ile aynı görünümü veren modern karşılığıyla değiştirin (ör. <center> yerine text-align: center).", "Genelde eski bir içerik editöründen gelir; şablondaki ya da içerikteki kaynağı temizleyin."],
    example: '<p style="text-align:center">…</p>',
    impact: "düşük",
    effort: "kolay",
  },
  "low-text-ratio": {
    what: "Sayfanın HTML'inin çok küçük bir kısmı okunabilir metin; geri kalanı kod, script ve stil.",
    why: "AI motorları ve arama motorları sayfayı metinden anlar; metin azsa sayfa neyle ilgili olduğunu zayıf anlatır ve sayfa ağır yüklenir.",
    steps: ["Sayfanın ana konusunu anlatan metni artırın (kısa giriş, sık sorulan sorular).", "Satır içi (inline) büyük script ve stilleri ayrı dosyaya taşıyın, kullanılmayan kodu kaldırın."],
    impact: "düşük",
    effort: "orta",
  },
  "missing-expected-schema": {
    what: "Sayfanın tipi (ana sayfa, ürün, yazı, şube/mağaza) belli ama o tipe uygun yapısal veri (schema) yok.",
    why: "AI motorları ve Google ürünü, fiyatı, yazarı ya da adresi bu şemadan okur. Uygun şeması olmayan sayfa karşılaştırma ve öneri cevaplarında daha az kaynak gösterilir.",
    steps: ["Ana sayfaya WebSite, ürün sayfasına Product (ad, görsel, açıklama, fiyat), yazıya Article (başlık, yazar, tarih), şube/mağaza sayfasına LocalBusiness (ad, adres, telefon) ekleyin.", "Şemayı sayfayı üreten şablona bir kez ekleyin; aynı tipteki bütün sayfalar düzelir.", "Google Zengin Sonuçlar Testi ile doğrulayın."],
    example: '<script type="application/ld+json">{"@context":"https://schema.org","@type":"Product","name":"…","image":"…","description":"…","offers":{"@type":"Offer","price":"…","priceCurrency":"TRY"}}</script>',
    impact: "yüksek",
    effort: "orta",
  },
  "missing-og-image": {
    what: "Sayfada og:image (paylaşım görseli) etiketi yok.",
    why: "Link WhatsApp, LinkedIn, Facebook ya da X'te paylaşıldığında görselsiz, sönük bir kart çıkar; tıklanma düşer.",
    steps: ["Sayfa detayında 'Paylaşım görseli' alanından 1200×630 görseli ücretsiz üretin.", "'WordPress'e uygula' ile öne çıkan görsel olarak yükleyin (Epicsem Connector varsa og:image olarak da basılır)."],
    example: '<meta property="og:image" content="https://siteniz.com/paylasim.png" />',
    impact: "orta",
    effort: "kolay",
  },
  "missing-twitter-card": {
    what: "twitter:card etiketi yok.",
    why: "X (Twitter) paylaşımlarında büyük görselli kart yerine küçük bağlantı görünür.",
    steps: ["<head> içine twitter:card etiketini ekleyin; SEO eklentileri bunu ayarlardan açar."],
    example: '<meta name="twitter:card" content="summary_large_image" />',
    impact: "düşük",
    effort: "kolay",
  },
  "no-favicon": {
    what: "Sitede favicon tanımlı değil.",
    why: "Google arama sonuçlarında ve tarayıcı sekmelerinde site ikonu görünmez; marka tanınırlığı düşer.",
    steps: ["En az 48×48 px bir ikon yükleyin (WordPress: Görünüm › Özelleştir › Site Kimliği)."],
    example: '<link rel="icon" href="/favicon.ico" sizes="any" />',
    impact: "düşük",
    effort: "kolay",
  },
  "bad-charset": {
    what: "Sayfa karakter kodlamasını UTF-8 olarak bildirmiyor.",
    why: "Türkçe karakterler (ğ, ş, ı) bozuk görünebilir; arama motorları metni yanlış okuyabilir.",
    steps: ["<head>'in en başına meta charset etiketini ekleyin."],
    example: '<meta charset="utf-8" />',
    impact: "düşük",
    effort: "kolay",
  },
  "placeholder-text": {
    what: "Sayfada 'lorem ipsum' gibi örnek metin kalmış.",
    why: "Yarım kalmış izlenimi verir; Google ve AI motorları bu sayfayı düşük kaliteli sayar.",
    steps: ["Örnek metni gerçek içerikle değiştirin ya da sayfayı yayından kaldırın."],
    impact: "orta",
    effort: "kolay",
  },
  "dev-leakage": {
    what: "Sayfa kodunda localhost ya da staging/test sunucusu adresi var.",
    why: "Kırık görsel/linklere yol açar ve geliştirme ortamınızı dışarı açabilir.",
    steps: ["Veritabanında eski adresleri canlı adresle değiştirin (WordPress: Better Search Replace eklentisi)."],
    impact: "orta",
    effort: "kolay",
  },
  "heading-skip": {
    what: "Başlık seviyeleri atlanıyor (ör. H2'den sonra doğrudan H4).",
    why: "Sayfanın içerik ağacı bozulur; ekran okuyucular ve AI motorları bölümleri yanlış yorumlayabilir.",
    steps: ["Başlıkları sırayla kullanın: H1 › H2 › H3. Görsel boyut için CSS kullanın, başlık seviyesini değil."],
    impact: "düşük",
    effort: "kolay",
  },
  "empty-heading": {
    what: "İçi boş başlık etiketi (H1–H6) var.",
    why: "Erişilebilirlik hatasıdır ve sayfa yapısını bozar.",
    steps: ["Boş başlıkları silin ya da içini doldurun (genelde tema/sayfa oluşturucu kalıntısıdır)."],
    impact: "düşük",
    effort: "kolay",
  },
  "unsafe-target-blank": {
    what: "Yeni sekmede açılan dış linklerde rel=\"noopener\" yok.",
    why: "Eski tarayıcılarda açılan sayfa sizin sekmenizi yönlendirebilir (güvenlik).",
    steps: ["target=\"_blank\" olan dış linklere rel=\"noopener noreferrer\" ekleyin."],
    example: '<a href="https://..." target="_blank" rel="noopener noreferrer">',
    impact: "düşük",
    effort: "kolay",
  },
  "meta-refresh": {
    what: "Sayfa meta refresh ile yönlendiriyor ya da kendini yeniliyor.",
    why: "Google bunu zayıf bir yönlendirme sayar; kullanıcı deneyimini ve erişilebilirliği bozar.",
    steps: ["Meta refresh yerine sunucu tarafında 301 yönlendirme kullanın."],
    impact: "orta",
    effort: "kolay",
  },
  "unrendered-markdown": {
    what: "Sayfada işlenmemiş Markdown görünüyor (**kalın**, ## başlık, [link](...)).",
    why: "Okuyucuya bozuk görünür; içerik kopyalanırken biçim kaybolmuş demektir.",
    steps: ["İçeriği HTML olarak yapıştırın ya da editörde Markdown'u biçimlendirilmiş hâle çevirin."],
    impact: "orta",
    effort: "kolay",
  },
  "dead-end-page": {
    what: "Sayfada sitenin diğer sayfalarına giden hiç link yok.",
    why: "Ziyaretçi ve tarayıcı sayfada sıkışır; link değeri başka sayfalara aktarılmaz.",
    steps: ["İlgili 2–3 sayfaya bağlam içi link ekleyin (AI SEO Editör'ün 'Linkler' sekmesi öneri verir)."],
    impact: "orta",
    effort: "kolay",
  },
  "url-uppercase": {
    what: "Adreste büyük harf var.",
    why: "Aynı sayfa büyük/küçük harfli iki adreste açılabilir (kopya içerik).",
    steps: ["Adresleri küçük harfe çevirin, eski adresten 301 yönlendirme yapın."],
    impact: "düşük",
    effort: "orta",
  },
  "url-underscore": {
    what: "Adreste kelimeler alt çizgiyle (_) ayrılmış.",
    why: "Google kelime ayırıcı olarak tireyi (-) tanır; alt çizgi kelimeleri birleştirir.",
    steps: ["Yeni sayfalarda tire kullanın; eski adresleri değiştirirseniz 301 yönlendirme ekleyin."],
    impact: "düşük",
    effort: "orta",
  },
  "url-too-long": {
    what: "Adres 115 karakterden uzun.",
    why: "Paylaşımda kesilir, okunması zordur; kısa adresler daha çok tıklanır.",
    steps: ["Slug'ı ana kelimeye indirin (ör. /abiye-secimi), eski adresten 301 yönlendirin."],
    impact: "düşük",
    effort: "orta",
  },
  "missing-security-headers": {
    what: "Ana sayfa temel güvenlik başlıklarını göndermiyor (X-Content-Type-Options, X-Frame-Options, Referrer-Policy).",
    why: "Tıklama hırsızlığı (clickjacking) ve içerik türü saldırılarına karşı koruma eksik; güven sinyali zayıflar.",
    steps: ["Sunucu, CDN (Cloudflare › Transform Rules) ya da bir güvenlik eklentisiyle başlıkları ekleyin."],
    example: "X-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\nReferrer-Policy: strict-origin-when-cross-origin",
    impact: "düşük",
    effort: "kolay",
  },
  "no-compression": {
    what: "Sunucu sayfaları sıkıştırmadan (gzip/Brotli olmadan) gönderiyor.",
    why: "Sayfa 3–5 kat daha yavaş iner; mobilde hız ve Core Web Vitals kötüleşir.",
    steps: ["Hosting panelinden ya da CDN'den gzip/Brotli sıkıştırmayı açın (Cloudflare'de varsayılan açıktır)."],
    impact: "orta",
    effort: "kolay",
  },
  "stale-copyright": {
    what: "Alt bilgideki telif yılı eski.",
    why: "Sitenin güncellenmediği izlenimini verir; güven sinyalini zayıflatır.",
    steps: ["Alt bilgideki yılı otomatik güncellenecek şekilde ayarlayın."],
    example: "© <?php echo date('Y'); ?> Marka Adı",
    impact: "düşük",
    effort: "kolay",
  },
  "no-organization-schema": {
    what: "Ana sayfada Organization (ya da LocalBusiness) yapısal verisi yok.",
    why: "Google ve AI motorları markanızı bir varlık olarak tanımlamakta zorlanır (logo, sosyal hesaplar, iletişim).",
    steps: ["Ana sayfa detayında 'Schema' alanından Organization schema'sını üretip WordPress'e uygulayın.", "sameAs alanına sosyal medya hesaplarını ekleyin."],
    impact: "orta",
    effort: "kolay",
  },
  "no-about-page": {
    what: "Hakkımızda / kurumsal sayfası bulunamadı.",
    why: "Kim olduğunuzu anlatan sayfa E-E-A-T (güven) sinyalidir; AI motorları markayı tanıtırken buradan bilgi alır.",
    steps: ["Kuruluş hikâyesi, ekip, adres ve uzmanlığı anlatan bir Hakkımızda sayfası ekleyin ve menüden linkleyin."],
    impact: "orta",
    effort: "orta",
  },
  "no-contact-page": {
    what: "İletişim sayfası bulunamadı.",
    why: "Gerçek bir işletme olduğunuzu gösteren temel güven sinyalidir.",
    steps: ["Telefon, e-posta, adres ve harita içeren bir İletişim sayfası ekleyin; menüden ve alt bilgiden linkleyin."],
    impact: "orta",
    effort: "kolay",
  },
  "no-privacy-page": {
    what: "Gizlilik politikası / KVKK aydınlatma metni bulunamadı.",
    why: "Türkiye'de KVKK gereği zorunludur; ayrıca güven ve reklam platformu onayları için gereklidir.",
    steps: ["Gizlilik politikası ve KVKK aydınlatma metnini yayınlayın, alt bilgiden linkleyin."],
    impact: "orta",
    effort: "kolay",
  },
  "ai-citation-bots-blocked": {
    what: "robots.txt, AI arama ve alıntı botlarından en az birini engelliyor (OAI-SearchBot, Claude-SearchBot, PerplexityBot, Googlebot, Bingbot…).",
    why: "Bu botlar ChatGPT, Claude, Perplexity, Google AI Overviews ve Copilot cevaplarında gösterilecek sayfaları toplar. Engellenirse site bu cevaplarda kaynak olarak çıkamaz.",
    steps: [
      "robots.txt'yi açın ve bu botlar için 'Disallow: /' kuralını kaldırın.",
      "Cloudflare / WAF'ta 'AI botlarını engelle' gibi bir ayar açıksa arama botlarına izin verin.",
      "Eğitim botlarını (GPTBot, ClaudeBot, Google-Extended) engellemeye devam edebilirsiniz — bu alıntıları etkilemez.",
    ],
    example: "User-agent: OAI-SearchBot\nAllow: /\n\nUser-agent: Claude-SearchBot\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /",
    impact: "yüksek",
    effort: "kolay",
  },
  "ai-training-bots-blocked": {
    what: "robots.txt, AI eğitim botlarını engelliyor (GPTBot, ClaudeBot, Google-Extended, CCBot…).",
    why: "Bu bilinçli bir tercih olabilir: içerik model eğitiminde kullanılmaz. AI cevaplarında alıntılanmayı doğrudan etkilemez, ama modellerin markanızı 'tanımasını' azaltabilir.",
    steps: ["Bilinçli bir kararsa dokunmayın.", "Markanızın AI'lar tarafından daha iyi tanınmasını istiyorsanız bu botlara izin verin."],
    impact: "düşük",
    effort: "kolay",
  },
  "no-sitemap-in-robots": {
    what: "robots.txt'de 'Sitemap:' satırı yok.",
    why: "Arama ve AI botları sitemap'i robots.txt'den bulur; yoksa yeni sayfaları geç keşfeder.",
    steps: ["robots.txt'nin sonuna sitemap adresinizi ekleyin."],
    example: "Sitemap: https://siteniz.com/sitemap.xml",
    impact: "düşük",
    effort: "kolay",
  },
  "snippet-blocked": {
    what: "Sayfa 'nosnippet' ya da çok düşük 'max-snippet' değeri kullanıyor.",
    why: "Google bu sayfadan metin alıntılayamaz; AI Overviews ve AI Mode'da kaynak olarak gösterilemez, normal sonuçlarda da açıklama çıkmaz.",
    steps: ["Meta robots etiketinden 'nosnippet' kaldırın.", "max-snippet kullanıyorsanız -1 (sınırsız) yapın."],
    example: '<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">',
    impact: "yüksek",
    effort: "kolay",
  },
  "nosnippet-heavy": {
    what: "Sayfa metninin %10'undan fazlası data-nosnippet ile işaretli.",
    why: "İşaretli bölümler Google ve AI özetlerinde alıntılanamaz.",
    steps: ["data-nosnippet'i yalnızca gerçekten gizlenmesi gereken kısa alanlarda (fiyat, kişisel bilgi) kullanın."],
    impact: "orta",
    effort: "kolay",
  },
  "no-author": {
    what: "Yazı sayfasında yazar bilgisi bulunamadı (görünür yazar adı ya da schema 'author').",
    why: "Google ve AI motorları kimin yazdığını güven (E-E-A-T) sinyali olarak kullanır; yazarsız içerik daha az alıntılanır.",
    steps: ["Yazının üstüne yazar adını ve yazar sayfasına linki ekleyin.", "Article schema'sına 'author' alanını ekleyin."],
    example: '"author": { "@type": "Person", "name": "Ad Soyad", "url": "https://siteniz.com/yazar/ad-soyad" }',
    impact: "orta",
    effort: "kolay",
  },
  "no-date": {
    what: "Yazı sayfasında yayın/güncelleme tarihi bulunamadı.",
    why: "AI motorları güncel kaynakları tercih eder; tarih olmayınca içeriğin ne kadar güncel olduğunu anlayamaz.",
    steps: ["Yazıda görünür bir yayın ve güncelleme tarihi gösterin.", "Article schema'sına datePublished ve dateModified ekleyin."],
    example: '"datePublished": "2026-10-01", "dateModified": "2026-10-11"',
    impact: "orta",
    effort: "kolay",
  },
  "future-date": {
    what: "Sayfadaki yayın/güncelleme tarihi gelecekte.",
    why: "Google gelecek tarihi güvenilmez sayar; tarih sinyali yok sayılabilir.",
    steps: ["Schema ve sayfadaki tarihleri gerçek yayın tarihiyle düzeltin.", "Saat dilimi ayarını kontrol edin."],
    impact: "orta",
    effort: "kolay",
  },
  "schema-name-hidden": {
    what: "Article schema'sındaki başlık (headline) sayfanın görünen metninde geçmiyor.",
    why: "Google, yapısal verinin sayfada görünen içerikle eşleşmesini ister; eşleşmezse zengin sonuç ve AI özetlerinde kullanılmayabilir.",
    steps: ["Schema 'headline' değerini sayfadaki H1 ile aynı yapın."],
    impact: "düşük",
    effort: "kolay",
  },
  "low-citability": {
    what: "Sayfanın AI alıntılanabilirlik puanı 45'in altında.",
    why: "Metin, AI motorlarının kolayca alıntılayacağı biçimde değil: doğrudan cevap, sayısal veri, kaynak ya da kısa bağımsız paragraflar eksik.",
    steps: [
      "Her ara başlığın altındaki ilk cümlede soruyu doğrudan cevaplayın.",
      "Somut sayılar ve güvenilir kaynaklara atıf ekleyin.",
      "Paragrafları 2–4 cümleye indirin, liste/tablo ve kısa bir SSS bölümü ekleyin.",
      "'AI SEO Editör'de aç' ile sayfanın puanını canlı görerek düzeltin.",
    ],
    impact: "yüksek",
    effort: "orta",
  },
  broken: {
    what: "Sayfa açılmıyor: sunucu 4xx (bulunamadı/yasak) ya da 5xx (sunucu hatası) döndürüyor.",
    why: "Ziyaretçi ve Google boş bir sayfaya düşer; bu adrese gelen link değeri kaybolur ve tarama bütçesi boşa harcanır.",
    steps: [
      "Sayfa yanlışlıkla silindiyse geri getirin.",
      "Kalıcı olarak kaldırıldıysa 301 ile en yakın ilgili sayfaya (kategori/benzer ürün) yönlendirin.",
      "Bu adrese link veren iç sayfaları bulup linkleri yeni adrese çevirin (Sorunlar › 'Kırık iç link içeriyor').",
      "Sitemap'ten çıkarın.",
    ],
    example: "# .htaccess (Apache)\nRedirect 301 /eski-sayfa /yeni-sayfa",
    impact: "yüksek",
    effort: "kolay",
  },
  "broken-outlinks": {
    what: "Bu sayfada, açılmayan (4xx/5xx) bir sayfaya giden iç link var.",
    why: "Kullanıcıyı çıkmaza sokar, Google'a sitenin bakımsız olduğu sinyalini verir ve link değeri boşa gider.",
    steps: ["Sayfa ayrıntısında 'Kırık sayfalara giden linkler' listesine bakın.", "Her linki çalışan doğru adrese çevirin ya da kaldırın.", "Menü/footer'daysa tek değişiklik tüm siteyi düzeltir."],
    impact: "yüksek",
    effort: "kolay",
  },
  "redirect-chain": {
    what: "Yönlendirme başka bir yönlendirmeye gidiyor (A → B → C).",
    why: "Her adım sayfayı yavaşlatır, link değerinin bir kısmı kaybolabilir; Google uzun zincirleri yarıda bırakabilir.",
    steps: ["İlk yönlendirmeyi doğrudan son adrese (C) yönlendirin.", "Bu adrese verilen iç linkleri de doğrudan son adrese çevirin.", "http→https ve www yönlendirmelerini tek adımda birleştirin."],
    example: "# A doğrudan C'ye\nRedirect 301 /a /c",
    impact: "yüksek",
    effort: "kolay",
  },
  "missing-title": {
    what: "Sayfada <title> etiketi yok ya da boş.",
    why: "Title, Google sonucunda ve AI yanıtlarında sayfanın başlığıdır; yoksa Google kendi uydurur ve tıklama oranı düşer.",
    steps: ["Sayfanın konusunu ve ana anahtar kelimeyi içeren 50–60 karakterlik bir başlık yazın.", "Anahtar kelimeyi başa, marka adını sona koyun.", "Her sayfada benzersiz olsun."],
    example: "<title>Kadın Abiye Elbise Modelleri 2026 | Markanız</title>",
    impact: "yüksek",
    effort: "kolay",
  },
  "duplicate-title": {
    what: "Birden çok sayfa aynı title'ı kullanıyor.",
    why: "Sayfalar aynı aramada birbiriyle yarışır (cannibalization); Google hangisini göstereceğini seçemez.",
    steps: ["Her sayfanın diğerlerinden farkını (ürün adı, renk, şehir, kategori) title'a ekleyin.", "Gerçekten aynı içerikse sayfaları birleştirin ya da canonical ile tek sayfayı işaret edin.", "CMS şablonu title'ı otomatik üretiyorsa şablona sayfaya özel alan ekleyin."],
    impact: "yüksek",
    effort: "orta",
  },
  "duplicate-meta-description": {
    what: "Birden çok sayfa aynı meta açıklamayı kullanıyor.",
    why: "Arama sonucunda sayfalar birbirinden ayırt edilemez, tıklama oranı düşer.",
    steps: ["Her sayfa için içeriğine özel 140–160 karakterlik bir açıklama yazın.", "Şablondan gelen sabit açıklamayı kaldırın."],
    impact: "orta",
    effort: "orta",
  },
  "mixed-content": {
    what: "HTTPS sayfa, http:// ile başlayan görsel/script/CSS yüklüyor.",
    why: "Tarayıcı güvenlik uyarısı gösterir ya da kaynağı engeller; sayfa bozuk görünebilir.",
    steps: ["Sayfa ayrıntısında http:// kaynakları bulun.", "Adresleri https:// ile değiştirin (kaynak https desteklemiyorsa dosyayı kendi sunucunuza alın)."],
    example: '<img src="https://site.com/gorsel.jpg">',
    impact: "yüksek",
    effort: "kolay",
  },
  "missing-meta-description": {
    what: "Sayfada meta açıklama yok.",
    why: "Google sonuçta sayfadan rastgele bir parça gösterir; ikna edici bir özet olmadığı için tıklama oranı düşer.",
    steps: ["Sayfayı 140–160 karakterde özetleyin.", "Ana anahtar kelimeyi ve bir fayda/çağrı (ücretsiz kargo, hemen inceleyin…) ekleyin."],
    example: '<meta name="description" content="2026 abiye elbise modelleri: 200+ model, aynı gün kargo ve kolay iade. Bedeninizi seçin, hemen inceleyin.">',
    impact: "orta",
    effort: "kolay",
  },
  "title-too-long": {
    what: "Title 60 karakterden uzun.",
    why: "Google sonucunda kesilir (…), sondaki önemli kelimeler görünmez.",
    steps: ["Gereksiz kelimeleri ve tekrarları çıkarın.", "Anahtar kelimeyi başa alın, marka adını kısaltın ya da sona koyun.", "60 karakterin altına indirin."],
    impact: "düşük",
    effort: "kolay",
  },
  "title-too-short": {
    what: "Title 30 karakterden kısa.",
    why: "Sayfanın konusunu yeterince anlatmaz; ek anahtar kelimelerle sıralanma fırsatı kaçar.",
    steps: ["Konu + nitelik + marka formülüyle 30–60 karaktere genişletin (ör. 'Abiye' → 'Abiye Elbise Modelleri ve Fiyatları | Marka')."],
    impact: "düşük",
    effort: "kolay",
  },
  "meta-description-too-long": {
    what: "Meta açıklama 160 karakterden uzun.",
    why: "Arama sonucunda kesilir; mesajın sonu görünmez.",
    steps: ["En önemli bilgiyi ilk 120 karaktere koyun.", "Toplamı 160 karakterin altına indirin."],
    impact: "düşük",
    effort: "kolay",
  },
  "meta-description-too-short": {
    what: "Meta açıklama 70 karakterden kısa.",
    why: "Sonuçta yeterli bilgi vermez; Google çoğu zaman kendi metnini seçer.",
    steps: ["Sayfanın sunduğu faydayı ve bir çağrıyı ekleyerek 140–160 karaktere tamamlayın."],
    impact: "düşük",
    effort: "kolay",
  },
  "missing-h1": {
    what: "Sayfada H1 başlığı yok.",
    why: "H1, sayfanın ana konusunu kullanıcıya, Google'a ve AI motorlarına söyleyen başlıktır.",
    steps: ["Sayfanın en üstüne konuyu anlatan tek bir H1 ekleyin.", "Logo ya da slider metni H1 olmamalı; içerik başlığı H1 olmalı."],
    example: "<h1>Kadın Abiye Elbise Modelleri</h1>",
    impact: "orta",
    effort: "kolay",
  },
  "multiple-h1": {
    what: "Sayfada birden fazla H1 var.",
    why: "Ana konu bulanıklaşır; tema genelde logo/menü metnini de H1 yapıyordur.",
    steps: ["Sayfanın ana başlığını H1 bırakın.", "Diğer H1'leri H2/H3'e çevirin (genelde tema şablonunda tek değişiklik)."],
    impact: "düşük",
    effort: "kolay",
  },
  "thin-content": {
    what: "Sayfada 200 kelimeden az metin var.",
    why: "Kullanıcının sorusuna yeterli cevap vermez; Google ve AI motorları bu sayfaları az değerli görür, nadiren alıntılar.",
    steps: ["Sayfanın cevaplaması gereken 3–5 soruyu çıkarın (ne, nasıl, kimin için, fiyat, fark).", "Her soruyu kısa bir H2 + 2–3 cümlelik cevapla ekleyin.", "Ürün sayfasıysa özellik tablosu, beden/kullanım bilgisi ve SSS ekleyin.", "Değeri yoksa benzer sayfayla birleştirin ya da noindex yapın."],
    impact: "orta",
    effort: "orta",
  },
  "images-missing-alt": {
    what: "Sayfadaki bazı görsellerin alt metni yok.",
    why: "Görsel aramada görünmezler, ekran okuyucular okuyamaz; Google ve AI görselin ne olduğunu anlayamaz.",
    steps: ["Her görsele ne gösterdiğini anlatan kısa bir alt metni yazın (5–12 kelime).", "Anahtar kelime doldurmayın; görseli doğal anlatın.", "Sadece süs olan görsellere alt=\"\" verin."],
    example: '<img src="abiye-kirmizi.jpg" alt="Kırmızı saten uzun abiye elbise, önden görünüm">',
    impact: "orta",
    effort: "kolay",
  },
  "missing-canonical": {
    what: "Sayfada canonical etiketi yok.",
    why: "Parametreli (?utm, ?sort) ya da kopya adresler aynı içeriği bölüşür; Google yanlış adresi seçebilir.",
    steps: ["Her sayfanın <head> bölümüne kendi temiz adresini gösteren canonical ekleyin.", "Çoğu CMS'de (WordPress + Yoast/RankMath, Shopify) bir ayarla açılır."],
    example: '<link rel="canonical" href="https://site.com/abiye-elbise">',
    impact: "orta",
    effort: "kolay",
  },
  "missing-viewport": {
    what: "Sayfada mobil viewport etiketi yok.",
    why: "Sayfa mobilde küçülmüş masaüstü gibi görünür; Google mobil sürüme göre sıralar.",
    steps: ["<head> içine viewport etiketini ekleyin.", "Sonra sayfayı telefonda kontrol edin."],
    example: '<meta name="viewport" content="width=device-width, initial-scale=1">',
    impact: "yüksek",
    effort: "kolay",
  },
  "slow-response": {
    what: "Sunucu sayfayı 1,5 saniyeden geç gönderiyor.",
    why: "Yavaş sayfalar ziyaretçiyi kaçırır, Core Web Vitals'ı bozar ve Google daha az sayfa tarar.",
    steps: ["Sayfa önbelleğini (cache) açın (WordPress: WP Rocket/LiteSpeed Cache).", "CDN kullanın (Cloudflare).", "Yavaş eklenti/sorguları kaldırın, hosting planını kontrol edin."],
    impact: "orta",
    effort: "orta",
  },
  "large-page": {
    what: "Sayfanın HTML'i 500 KB'tan büyük.",
    why: "Mobilde geç yüklenir, tarayıcıyı yorar ve tarama bütçesini tüketir.",
    steps: ["Satır içi büyük script/CSS ve gömülü verileri ayrı dosyalara taşıyın.", "Sayfada gereksiz tekrar eden HTML bloklarını (dev menüler, gizli ürün listeleri) azaltın."],
    impact: "düşük",
    effort: "orta",
  },
  "orphan-page": {
    what: "Sayfa sitemap'te var ama sitedeki hiçbir sayfa ona link vermiyor.",
    why: "Google bu sayfaları zor bulur ve önemsiz sayar; link değeri alamazlar.",
    steps: ["Sayfayı ilgili kategori, menü ya da blog yazılarından linkleyin.", "Artık gereksizse kaldırıp sitemap'ten çıkarın (ya da 301 verin)."],
    impact: "orta",
    effort: "kolay",
  },
  redirect: {
    what: "Bu adres başka bir adrese yönlendiriyor (3xx).",
    why: "Tek başına sorun değildir; ama iç linkler yönlendirme yerine doğrudan son adrese gitmelidir.",
    steps: ["Bu adrese verilen iç linkleri yönlendirmenin hedefine çevirin.", "Sitemap'te yönlendiren adres yerine son adres olsun."],
    impact: "düşük",
    effort: "kolay",
  },
  "non-indexable": {
    what: "Sayfa Google'da çıkamaz: noindex var, canonical başka adresi gösteriyor ya da hata dönüyor.",
    why: "Bilerek yapılmadıysa önemli bir sayfa aramadan tamamen düşmüş olabilir.",
    steps: ["Sayfanın aramada görünmesi gerekiyor mu kontrol edin.", "Gerekiyorsa noindex'i kaldırın ya da canonical'ı sayfanın kendisine çevirin."],
    impact: "orta",
    effort: "kolay",
  },
  "noindex-tag": {
    what: "Sayfada noindex etiketi (ya da X-Robots-Tag) var.",
    why: "Sayfa Google sonuçlarından çıkarılır.",
    steps: ["Sepet, hesap, filtre sayfalarıysa doğru — dokunmayın.", "Ürün/kategori/blog sayfasıysa SEO eklentisindeki 'arama motorlarında gösterme' ayarını kapatın."],
    impact: "orta",
    effort: "kolay",
  },
  "deep-page": {
    what: "Sayfaya ana sayfadan en az 4 tıkla ulaşılıyor.",
    why: "Derindeki sayfalar daha seyrek taranır ve daha önemsiz görülür.",
    steps: ["Önemli sayfaları menüye, kategori sayfalarına ya da ana sayfadaki 'öne çıkanlar' bloğuna ekleyin.", "Sayfalama yerine kategori içi alt kategoriler/filtre linkleri kullanın."],
    impact: "düşük",
    effort: "orta",
  },
  "missing-h2": {
    what: "Uzun içerikte hiç H2 ara başlığı yok.",
    why: "Okunması zorlaşır; AI motorları cevabı bölümlere ayırıp alıntılamakta zorlanır.",
    steps: ["İçeriği soru biçiminde H2'lerle bölün (ör. 'Abiye nasıl seçilir?').", "Her H2'nin altında ilk cümlede doğrudan cevabı verin."],
    impact: "düşük",
    effort: "kolay",
  },
  "missing-schema": {
    what: "Sayfada yapısal veri (schema / JSON-LD) yok.",
    why: "Zengin sonuç (yıldız, fiyat, SSS) çıkmaz; ChatGPT, Gemini gibi AI motorları sayfanın ne olduğunu daha zor anlar.",
    steps: ["Sayfa türüne uygun schema seçin: ana sayfa → Organization + WebSite, ürün → Product, yazı → Article, SSS → FAQPage.", "JSON-LD'yi <head> içine ekleyin (SEO eklentileri çoğunu otomatik yapar).", "Google Zengin Sonuçlar Testi ile doğrulayın."],
    example: '<script type="application/ld+json">\n{"@context":"https://schema.org","@type":"Organization","name":"Markanız","url":"https://site.com","logo":"https://site.com/logo.png"}\n</script>',
    impact: "orta",
    effort: "orta",
  },
  "missing-lang": {
    what: "<html> etiketinde dil (lang) belirtilmemiş.",
    why: "Google ve ekran okuyucular sayfanın dilini tahmin etmek zorunda kalır.",
    steps: ["<html> etiketine doğru dil kodunu ekleyin (tema ayarlarında genelde site dili)."],
    example: '<html lang="tr">',
    impact: "düşük",
    effort: "kolay",
  },
  "missing-open-graph": {
    what: "Open Graph (og:) etiketleri yok.",
    why: "Sayfa WhatsApp, Instagram, LinkedIn ve bazı AI araçlarında başlıksız/görselsiz paylaşılır.",
    steps: ["og:title, og:description ve og:image etiketlerini ekleyin (SEO eklentilerinde hazır)."],
    example: '<meta property="og:title" content="Abiye Elbise Modelleri">\n<meta property="og:image" content="https://site.com/kapak.jpg">',
    impact: "düşük",
    effort: "kolay",
  },
  "not-in-sitemap": {
    what: "İndekslenebilir sayfa XML sitemap'te yok.",
    why: "Google sayfayı daha geç keşfeder.",
    steps: ["Sayfayı sitemap'e ekleyin (SEO eklentisi otomatik üretiyorsa sayfa türünün sitemap'e dahil olduğunu kontrol edin)."],
    impact: "düşük",
    effort: "kolay",
  },
};

/* — ek kontroller — */
Object.assign(ISSUE_INFO, {
  "redirect-loop": {
    what: "Yönlendirme zinciri bir yerde başa dönüyor (A → B → A); sayfa hiç açılmıyor.",
    why: "Tarayıcı 'çok fazla yönlendirme' hatası verir; Google sayfayı hiç indeksleyemez.",
    steps: ["Yönlendirmeler sekmesinde döngüyü adım adım görün.", "Döngüdeki kurallardan birini kaldırıp son adresi sabitleyin (genelde http/https veya www kuralı çakışıyordur)."],
    impact: "yüksek",
    effort: "orta",
  },
  "redirect-temporary": {
    what: "Sayfa 302/307 (geçici) yönlendirme kullanıyor.",
    why: "Geçici yönlendirmede Google eski adresi indekste tutar ve link değerini yeni adrese tam aktarmayabilir.",
    steps: ["Taşıma kalıcıysa yönlendirmeyi 301'e çevirin.", "Gerçekten geçiciyse (kampanya, bakım) olduğu gibi bırakın."],
    example: "# Apache\nRedirect 301 /eski /yeni",
    impact: "orta",
    effort: "kolay",
  },
  "https-to-http": {
    what: "HTTPS bir adres, HTTP bir adrese yönleniyor.",
    why: "Güvenli bağlantı bozulur, tarayıcı uyarı gösterebilir ve sinyal kaybı olur.",
    steps: ["Yönlendirme hedefini https:// ile değiştirin.", "Sunucuda tüm http isteklerini https'e çeviren tek bir kural bırakın."],
    impact: "yüksek",
    effort: "kolay",
  },
  "broken-external-links": {
    what: "Sayfada başka bir siteye giden ve artık açılmayan (4xx/5xx) link var.",
    why: "Ziyaretçiyi ölü sayfaya gönderir; içeriğin güncel olmadığı izlenimini verir.",
    steps: ["Linkler sekmesinde 'Kırık dış' filtresiyle linkleri bulun.", "Güncel adresle değiştirin ya da kaldırın."],
    impact: "orta",
    effort: "kolay",
  },
  "broken-images": {
    what: "Sayfadaki bir görsel açılmıyor (4xx/5xx).",
    why: "Sayfa bozuk görünür, görsel aramada hiç çıkmaz.",
    steps: ["Görseller sekmesinde kırık görselleri bulun.", "Dosyayı tekrar yükleyin ya da img etiketini doğru adresle güncelleyin."],
    impact: "yüksek",
    effort: "kolay",
  },
  "large-images": {
    what: "Sayfada 100 KB'tan büyük görsel var.",
    why: "Büyük görseller sayfayı yavaşlatır (LCP kötüleşir), mobil veri tüketir.",
    steps: ["Görselleri WebP/AVIF formatına çevirin.", "Ekranda gösterildiği boyuta küçültün (ör. 1600 px genişlik yeter).", "Sıkıştırın (TinyPNG, Squoosh) ve lazy-load açın."],
    example: '<img src="urun.webp" width="800" height="800" loading="lazy" alt="…">',
    impact: "orta",
    effort: "kolay",
  },
  "images-no-dimensions": {
    what: "Görsellerde width/height belirtilmemiş.",
    why: "Görsel yüklenince sayfa aşağı kayar (CLS); Core Web Vitals puanı düşer.",
    steps: ["Her <img> etiketine gerçek oranını veren width ve height ekleyin.", "Duyarlı tasarımda CSS'te height:auto kullanın."],
    example: '<img src="kapak.jpg" width="1200" height="630" style="height:auto">',
    impact: "düşük",
    effort: "kolay",
  },
  "empty-anchor": {
    what: "Metni olmayan iç link var (ör. sadece ikon, alt metinsiz görsel).",
    why: "Google ve ekran okuyucular linkin nereye gittiğini anlayamaz; link sinyali zayıflar.",
    steps: ["Linke görünür metin ekleyin ya da içindeki görsele alt metni verin.", "Sadece ikonsa aria-label ekleyin."],
    example: '<a href="/sepet" aria-label="Sepetim"><svg…/></a>',
    impact: "düşük",
    effort: "kolay",
  },
  "generic-anchor": {
    what: "İç linklerde 'tıklayın', 'devamı', 'buraya' gibi anlamsız metinler kullanılıyor.",
    why: "Link metni hedef sayfanın konusunu Google'a anlatır; anlamsız metin bu fırsatı harcar.",
    steps: ["Link metnini hedef sayfanın konusuyla değiştirin (ör. 'devamı' → 'abiye beden rehberi')."],
    impact: "düşük",
    effort: "kolay",
  },
  "nofollow-internal": {
    what: "Site içi linklerde rel=\"nofollow\" kullanılmış.",
    why: "Kendi sayfalarınıza link değerini aktarmayı engeller; genelde tema/eklenti hatasıdır.",
    steps: ["İç linklerden nofollow'u kaldırın.", "Bir sayfanın indekslenmesini istemiyorsanız o sayfaya noindex verin, linke nofollow değil."],
    impact: "düşük",
    effort: "kolay",
  },
  "too-many-links": {
    what: "Sayfada 150'den fazla link var.",
    why: "Link değeri çok fazla hedefe bölünür; kullanıcı için de karmaşıktır.",
    steps: ["Mega menü ve footer'daki gereksiz linkleri azaltın.", "Uzun listeleri kategori sayfalarına bölün."],
    impact: "düşük",
    effort: "orta",
  },
  "canonical-to-non200": {
    what: "Canonical etiketi yönlenen ya da kırık bir adresi gösteriyor.",
    why: "Google canonical'ı yok sayar ya da yanlış sayfayı indeksler.",
    steps: ["Canonical'ı açılan (200) son adrese çevirin.", "Çoğu zaman sayfanın kendi adresini göstermesi doğrudur."],
    impact: "yüksek",
    effort: "kolay",
  },
  "title-equals-h1": {
    what: "Title ve H1 kelimesi kelimesine aynı.",
    why: "Hata değil ama farklı yazarsanız aynı sayfa için iki ayrı anahtar kelime varyasyonu hedefleyebilirsiniz.",
    steps: ["Title'ı arama sonucu için (anahtar kelime + marka), H1'i sayfadaki okuyucu için yazın."],
    impact: "düşük",
    effort: "kolay",
  },
  "near-duplicate": {
    what: "Bu sayfanın metni başka bir sayfayla %85'ten fazla benziyor.",
    why: "Google benzer sayfalardan birini seçip diğerlerini göstermez; sayfalar birbirinin sıralamasını yer.",
    steps: ["Benzer sayfaları (Genel bakış › kopya grupları) birlikte inceleyin.", "Gerçekten aynıysa birleştirip 301 verin ya da canonical ile tek sayfayı gösterin.", "Ayrı kalacaksa her birine özgün içerik ekleyin (renk/beden/şehir farkı, özel SSS)."],
    impact: "orta",
    effort: "orta",
  },
  "noncanonical-in-sitemap": {
    what: "Site haritasındaki adres, sayfanın canonical etiketinde gösterdiği adresle aynı değil (ör. sonda fazladan / ya da parametre).",
    why: "Google'a çelişkili sinyal verir: site haritası bu adresi önerir, sayfa ise başka bir adresi asıl sayar. Tarama boşa gider, site haritasına güven azalır.",
    steps: ["Site haritasını üreten eklentide ya da şablonda adresleri canonical adresle birebir aynı biçimde (aynı / ve parametrelerle) üretin.", "Haritayı yeniden oluşturup Search Console'a tekrar gönderin."],
    impact: "orta",
    effort: "kolay",
  },
  "noindex-in-sitemap": {
    what: "Noindex olan sayfa sitemap'te listeleniyor.",
    why: "Google'a çelişkili sinyal verir: 'bu sayfayı tara' ama 'indeksleme'.",
    steps: ["Sayfa indekslenmeyecekse sitemap'ten çıkarın.", "İndekslenmeliyse noindex'i kaldırın."],
    impact: "orta",
    effort: "kolay",
  },
  "hreflang-invalid": {
    what: "hreflang etiketinde geçersiz bir dil/ülke kodu var.",
    why: "Google geçersiz kodu yok sayar; yanlış dildeki sayfa yanlış ülkede gösterilebilir.",
    steps: ["Kodları ISO formatında yazın: tr, en, en-GB, de-DE, x-default.", "'tr-TR' doğru, 'TR-tr' veya 'turkish' yanlış."],
    example: '<link rel="alternate" hreflang="en-GB" href="https://site.com/en/">',
    impact: "orta",
    effort: "kolay",
  },
  "hreflang-no-self": {
    what: "Sayfanın hreflang listesinde kendisi yok.",
    why: "Google her dil sürümünün kendini de listelemesini bekler.",
    steps: ["hreflang listesine sayfanın kendi dilini ve adresini ekleyin."],
    impact: "düşük",
    effort: "kolay",
  },
  "hreflang-no-return": {
    what: "Bu sayfa başka bir dil sürümünü gösteriyor ama o sayfa geri göstermiyor.",
    why: "Karşılıklı link yoksa Google hreflang eşleşmesini yok sayar.",
    steps: ["Her dil sürümünün diğer tüm sürümleri (ve kendini) listelediğinden emin olun."],
    impact: "orta",
    effort: "orta",
  },
  "no-https": {
    what: "Site HTTPS (SSL) kullanmıyor.",
    why: "Tarayıcılar 'güvenli değil' uyarısı gösterir; HTTPS bir Google sıralama sinyalidir.",
    steps: ["Hosting panelinden ücretsiz SSL (Let's Encrypt) açın.", "Tüm http adresleri https'e 301 ile yönlendirin."],
    impact: "yüksek",
    effort: "kolay",
  },
  "no-hsts": {
    what: "Sunucu HSTS (Strict-Transport-Security) başlığı göndermiyor.",
    why: "Tarayıcıya siteye her zaman HTTPS ile girmesini söyler; araya girme saldırılarını engeller.",
    steps: ["Sunucu veya CDN (Cloudflare › SSL › HSTS) ayarlarından HSTS'yi açın."],
    example: "Strict-Transport-Security: max-age=31536000; includeSubDomains",
    impact: "düşük",
    effort: "kolay",
  },
  "http-not-redirected": {
    what: "Sitenin http:// sürümü https://'e yönlenmeden açılıyor.",
    why: "Aynı site iki adreste açılır (kopya içerik) ve ziyaretçi güvensiz bağlantıda kalabilir.",
    steps: ["Sunucuda tüm http isteklerini https'e 301 ile yönlendiren kural ekleyin."],
    example: "# .htaccess\nRewriteEngine On\nRewriteCond %{HTTPS} off\nRewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]",
    impact: "yüksek",
    effort: "kolay",
  },
} satisfies Record<string, IssueInfo>);

/** Etkilenen URL için o sayfaya özgü kısa not (ör. mevcut title'ın uzunluğu). */
export function pageAdvice(code: string, row: { title: string | null; metaDescription: string | null; titleLength: number | null; metaDescriptionLength: number | null; h1Count: number; wordCount: number | null; metrics?: { imagesMissingAlt: number; imagesTotal: number; responseMs: number | null; htmlKb: number | null; depth: number | null; brokenOutlinks: string[]; redirectTarget: string | null; mixedContent: number; tech?: { pageType?: string | null; dupMeta?: string[]; deprecated?: string[]; textRatio?: number | null }; geo?: { citability: number | null; citabilityTop: string[]; maxSnippet: number | null; nosnippetRatio: number } } }, site?: { aiBlockedCitation?: string[]; aiBlockedTraining?: string[]; securityMissing?: string[] }): string | null {
  const m = row.metrics;
  switch (code) {
    case "title-too-long":
      return `${row.titleLength} karakter — ${(row.titleLength ?? 0) - 60} karakter kısaltın`;
    case "title-too-short":
      return `${row.titleLength} karakter: "${row.title}"`;
    case "meta-description-too-long":
      return `${row.metaDescriptionLength} karakter — ${(row.metaDescriptionLength ?? 0) - 160} karakter kısaltın`;
    case "meta-description-too-short":
      return `${row.metaDescriptionLength} karakter`;
    case "duplicate-title":
      return row.title ? `"${row.title}"` : null;
    case "multiple-h1":
      return `${row.h1Count} adet H1`;
    case "thin-content":
      return `${row.wordCount ?? 0} kelime — en az ${200 - (row.wordCount ?? 0)} kelime ekleyin`;
    case "images-missing-alt":
      return m ? `${m.imagesTotal} görselden ${m.imagesMissingAlt} tanesinde alt yok` : null;
    case "slow-response":
      return m?.responseMs != null ? `${m.responseMs} ms` : null;
    case "large-page":
      return m?.htmlKb != null ? `${m.htmlKb} KB` : null;
    case "deep-page":
      return m?.depth != null ? `${m.depth} tık derinlikte` : null;
    case "broken-outlinks":
      return m ? `${m.brokenOutlinks.length} kırık link` : null;
    case "redirect":
    case "redirect-chain":
      return m?.redirectTarget ? `→ ${m.redirectTarget.replace(/^https?:\/\/(www\.)?/, "")}` : null;
    case "missing-expected-schema": {
      const want: Record<string, string> = { home: "Ana sayfa: WebSite", product: "Ürün sayfası: Product", article: "Yazı: Article", local: "Şube/mağaza: LocalBusiness" };
      return m?.tech?.pageType ? `${want[m.tech.pageType] ?? m.tech.pageType} şeması bekleniyor` : null;
    }
    case "duplicate-meta-tags":
      return m?.tech?.dupMeta?.length ? m.tech.dupMeta.join(", ") : null;
    case "deprecated-html":
      return m?.tech?.deprecated?.length ? m.tech.deprecated.map((t) => `<${t}>`).join(", ") : null;
    case "low-text-ratio":
      return m?.tech?.textRatio != null ? `metin oranı %${m.tech.textRatio}` : null;
    case "mixed-content":
      return m ? `${m.mixedContent} http kaynak` : null;
    case "low-citability":
      return m?.geo?.citability != null ? `${m.geo.citability}/100 — önce: ${m.geo.citabilityTop.join(", ")}` : null;
    case "snippet-blocked":
      return m?.geo?.maxSnippet != null ? `max-snippet:${m.geo.maxSnippet}` : "nosnippet";
    case "nosnippet-heavy":
      return m?.geo ? `metnin %${Math.round(m.geo.nosnippetRatio * 100)}'i` : null;
    case "ai-citation-bots-blocked":
      return site?.aiBlockedCitation?.length ? site.aiBlockedCitation.join(", ") : null;
    case "missing-security-headers":
      return site?.securityMissing?.length ? `eksik: ${site.securityMissing.join(", ")}` : null;
    case "ai-training-bots-blocked":
      return site?.aiBlockedTraining?.length ? site.aiBlockedTraining.join(", ") : null;
    default:
      return null;
  }
}

const IMPACT_W: Record<Impact, number> = { yüksek: 3, orta: 2, düşük: 1 };
const EFFORT_W: Record<Effort, number> = { kolay: 1, orta: 1.6, zor: 2.5 };
/** Öneri sıralaması: etki × etkilenen sayfa / zorluk. */
export function priorityScore(code: string, affected: number): number {
  const info = ISSUE_INFO[code];
  if (!info) return affected * 0.5;
  return (IMPACT_W[info.impact] * Math.sqrt(affected)) / EFFORT_W[info.effort];
}

/** Semrush'ın "tematik raporları" gibi: her tema, ilgili sorunlardan arınmış sayfa yüzdesiyle puanlanır. */
export const THEMES: { key: string; label: string; codes: string[] }[] = [
  { key: "crawl", label: "Taranabilirlik", codes: ["broken", "redirect-chain", "redirect-loop", "non-indexable", "noindex-tag", "not-in-sitemap", "deep-page", "canonical-to-non200", "noindex-in-sitemap", "noncanonical-in-sitemap"] },
  { key: "links", label: "Linkleme", codes: ["broken-outlinks", "broken-external-links", "orphan-page", "redirect", "empty-anchor", "nofollow-internal"] },
  { key: "content", label: "İçerik & meta", codes: ["missing-title", "duplicate-title", "title-too-long", "title-too-short", "missing-meta-description", "duplicate-meta-description", "meta-description-too-long", "meta-description-too-short", "missing-h1", "multiple-h1", "thin-content", "missing-h2"] },
  { key: "perf", label: "Performans", codes: ["slow-response", "large-page", "large-images", "images-no-dimensions"] },
  { key: "tech", label: "Mobil & teknik", codes: ["bad-charset", "meta-refresh", "dev-leakage", "unrendered-markdown", "placeholder-text", "no-favicon", "no-compression", "heading-skip", "empty-heading", "dead-end-page", "missing-og-image", "missing-og-description", "duplicate-meta-tags", "deprecated-html", "low-text-ratio", "missing-twitter-card", "no-about-page", "no-contact-page", "no-privacy-page", "no-organization-schema", "missing-viewport", "missing-lang", "mixed-content", "missing-canonical", "images-missing-alt", "broken-images", "https-to-http", "no-https", "http-not-redirected"] },
  { key: "ai", label: "AI & GEO", codes: ["missing-schema", "missing-expected-schema", "missing-open-graph", "ai-citation-bots-blocked", "snippet-blocked", "nosnippet-heavy", "low-citability", "no-author", "no-date", "future-date", "schema-name-hidden", "no-sitemap-in-robots"] },
];
