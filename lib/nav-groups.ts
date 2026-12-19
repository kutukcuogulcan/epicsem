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
    title: "Anahtar Kelime ve Trafik",
    desc: "Ne aranıyor, sitene kim geliyor.",
    items: [
      { href: "/keywords", label: "Anahtar Kelime Planlayıcı", icon: "keywords", desc: "Hacim, zorluk ve fikir: hangi kelimeyi hedefleyeceğini seç." },
      { href: "/search-console", label: "Google Trafiği", icon: "rankings", badge: "YENİ", desc: "Search Console tıklama ve gösterimleri, hızlı kazanımlar, yamyamlık." },
      { href: "/ai-traffic", label: "AI Trafiği", icon: "rankings", badge: "YAKINDA", desc: "ChatGPT, Gemini, Perplexity'den gelen ziyaretçiler (GA4)." },
    ],
  },
  {
    title: "Sıralama, SERP ve AI",
    desc: "Google'da, haritada ve AI cevaplarında neredesin.",
    items: [
      { href: "/rankings", label: "Sıra Takibi", icon: "rankings", desc: "Kelimelerin günlük Google sırası, düşenler ve nedeni." },
      { href: "/serp", label: "SERP Analizi", icon: "check", badge: "YENİ", desc: "Bir kelimede ilk 10, AI özeti, PAA ve içerik boşlukları." },
      { href: "/rakip-kiyaslama", label: "Rakip Kıyaslama", icon: "gap", badge: "YENİ", desc: "Aynı kelimelerde rakiplerle sıra, ilk 3 ve tahmini tıklama payı." },
      { href: "/harita-sira", label: "Harita Sıra Takibi", icon: "local", badge: "YENİ", desc: "Google Haritalar'da bölge bölge sıran (ızgara tarama)." },
      { href: "/geo", label: "GEO Görünürlük", icon: "geo", desc: "ChatGPT, Claude ve Gemini'de anılıyor musun, kaçıncı sıradasın." },
      { href: "/google-ai", label: "Google AI Özeti", icon: "geo", badge: "YAKINDA", desc: "Google AI özetinde markan ve siten geçiyor mu." },
      { href: "/itibar", label: "İtibar ve Yorumlar", icon: "reviews", desc: "Yorumlar ve AI'ın markanı nasıl anlattığı." },
    ],
  },
  {
    title: "Teknik SEO ve Backlink",
    desc: "Sitenin sağlığı, indeks ve linkler.",
    items: [
      { href: "/audit", label: "Site Denetimi", icon: "audit", also: ["/import"], desc: "Tüm siteyi tara: SEO hataları, AI erişimi, hazır düzeltmeler." },
      { href: "/article-writer", label: "Sayfa Analizi", icon: "article", desc: "Tek sayfanın SEO ve AI uyumunu puanla, eksikleri gör." },
      { href: "/monitor", label: "Sayfa İzleme", icon: "monitor", desc: "Önemli sayfalar bozulur ya da bot engellenirse haber ver." },
      { href: "/indexing", label: "İndeksleme", icon: "indexing", desc: "Sayfaları Google ve Bing'e hızlıca bildir." },
      { href: "/backlinks", label: "Backlinkler", icon: "backlinks", also: ["/bing"], desc: "Sana link veren siteler ve kaybedilen linkler." },
    ],
  },
  {
    title: "İçerik ve Raporlama",
    desc: "Üret, yayınla, müşteriye raporla.",
    items: [
      { href: "/editor", label: "Yazılar ve Takvim", icon: "editor", also: ["/calendar", "/campaigns", "/feeds"], desc: "Yazı üret, takvime koy, WordPress'e taslak gönder." },
      { href: "/uretici", label: "Meta, Şema, Alt Metin", icon: "article", badge: "YENİ", desc: "Sayfa için başlık, meta açıklama, şema ve alt metin üret." },
      { href: "/geo/aylik", label: "Raporlar", icon: "rankings", also: ["/geo/rapor", "/geo/karsilastir"], desc: "Müşteriye aylık rapor: PDF, paylaşım linki, düzenlenebilir bloklar." },
    ],
  },
  {
    title: "Yönetim",
    desc: "Proje, müşteri ve bağlantılar.",
    items: [
      { href: "/project", label: "Proje Ayarları", icon: "settings", desc: "Marka, rakipler ve takip edilen sorular." },
      { href: "/clients", label: "Müşteriler", icon: "clients", desc: "Ajans: müşteri projeleri tek yerde." },
      { href: "/satis-taramasi", label: "Satış Taraması", icon: "geo", badge: "YENİ", desc: "Potansiyel müşteriye hızlı tarama ve satış raporu." },
      { href: "/integrations", label: "Bağlantılar", icon: "integrations", desc: "GA4, Search Console, SerpApi, WordPress bağlantıları." },
    ],
  },
];
