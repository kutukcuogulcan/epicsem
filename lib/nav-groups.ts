// Single source of truth for "which tools exist and how are they grouped" — shared by
// Nav.tsx (marketing site's mega-menu), the homepage's own grid, and SidebarClient.tsx (the
// app-shell's left rail). Gruplar klasik SEO aracı düzeninde: Anahtar Kelime / Sıralama /
// Teknik SEO / İçerik / Yönetim.
export interface NavItem {
  href: string;
  label: string;
  icon: string;
  badge?: string;
  /** Araç dizininde kartta görünen tek satırlık açıklama. */
  desc?: string;
  /** Bu araca ait başka yollar (menüde ayrı durmaz ama bu öğe aktif görünür). */
  also?: string[];
}
export interface NavGroup {
  title: string;
  desc?: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: "Kelime ve Trafik",
    desc: "Ne aranıyor, sitene kim geliyor.",
    items: [
      { href: "/keywords", label: "Anahtar Kelime Planlayıcı", icon: "keywords", desc: "Hacim, zorluk ve fikir: hangi kelimeyi hedefleyeceğini seç." },
      { href: "/kelime-trendleri", label: "Kelime Trendleri", icon: "calendar", desc: "Son 12 ay aylık arama: zirve ve dip ay, mevsimsellik." },
      { href: "/search-console", label: "Google Trafiği", icon: "feeds", desc: "Search Console tıklama ve gösterimleri, hızlı kazanımlar, yamyamlık." },
    ],
  },
  {
    title: "Sıralama ve AI",
    desc: "Google'da ve AI cevaplarında neredesin.",
    items: [
      { href: "/rankings", label: "Sıra Takibi", icon: "rankings", desc: "Kelimelerin günlük Google sırası, düşenler ve nedeni." },
      { href: "/serp", label: "SERP Analizi", icon: "check", desc: "Bir kelimede ilk 10, AI özeti, PAA ve içerik boşlukları." },
      { href: "/serp-sensoru", label: "SERP Sensörü", icon: "campaigns", desc: "Kelimelerinde Google ilk 10'u ne kadar oynuyor; güncelleme mi, sen mi." },
      { href: "/rakip-kiyaslama", label: "Rakip Kıyaslama", icon: "gap", desc: "Aynı kelimelerde rakiplerle sıra, ilk 3 ve tahmini tıklama payı." },
      { href: "/geo", label: "GEO Görünürlük", icon: "geo", desc: "ChatGPT, Gemini ve Google AI Overviews'ta anılıyor musun, kaçıncı sıradasın." },
    ],
  },
  {
    title: "Teknik SEO",
    desc: "Sitenin sağlığı, indeks ve linkler.",
    items: [
      { href: "/audit", label: "Site Denetimi", icon: "audit", also: ["/import", "/uretici"], desc: "Tüm siteyi tara: SEO hataları, AI erişimi; eksik meta, şema ve alt metni üret." },
      { href: "/ic-linkleme", label: "İç Linkleme", icon: "backlinks", desc: "Az link alan sayfalar ve onlara link verecek sayfalar." },
      { href: "/article-writer", label: "Sayfa Analizi", icon: "article", desc: "Tek sayfanın SEO ve AI uyumunu puanla, eksikleri gör." },
      { href: "/monitor", label: "Sayfa İzleme", icon: "monitor", desc: "Önemli sayfalar bozulur ya da bot engellenirse haber ver." },
      { href: "/indexing", label: "İndeksleme", icon: "indexing", desc: "Sayfaları Google ve Bing'e hızlıca bildir." },
      { href: "/backlinks", label: "Backlinkler", icon: "backlinks", also: ["/bing"], desc: "Sana link veren siteler ve kaybedilen linkler." },
    ],
  },
  {
    title: "İçerik ve Rapor",
    desc: "Üret, yayınla, müşteriye raporla.",
    items: [
      { href: "/editor", label: "Yazılar ve Takvim", icon: "editor", also: ["/calendar", "/campaigns", "/feeds"], desc: "Yazı üret, takvime koy, WordPress'e taslak gönder." },
      { href: "/geo/aylik", label: "Raporlar", icon: "listing", also: ["/geo/rapor", "/geo/karsilastir"], desc: "Müşteriye aylık rapor: PDF, paylaşım linki, düzenlenebilir bloklar." },
    ],
  },
  {
    title: "Yönetim",
    desc: "Proje ve bağlantılar.",
    items: [
      { href: "/project", label: "Proje Ayarları", icon: "settings", desc: "Marka, rakipler ve takip edilen sorular." },
      { href: "/integrations", label: "Bağlantılar", icon: "integrations", desc: "GA4, Search Console, SerpApi, WordPress bağlantıları." },
    ],
  },
];
