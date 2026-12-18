// Single source of truth for "which tools exist and how are they grouped" — shared by
// Nav.tsx (marketing site's mega-menu), the homepage's own grid, and SidebarClient.tsx (the
// app-shell's left rail). Gruplar klasik SEO aracı düzeninde: Anahtar Kelime / Sıralama /
// Teknik SEO / İçerik / Yönetim.
export interface NavItem {
  href: string;
  label: string;
  icon: string;
  badge?: string;
  /** Bu araca ait başka yollar (menüde ayrı durmaz ama bu öğe aktif görünür). */
  also?: string[];
}
export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: "Anahtar Kelime ve Trafik",
    items: [
      { href: "/keywords", label: "Anahtar Kelime Planlayıcı", icon: "keywords" },
      { href: "/search-console", label: "Google Trafiği", icon: "rankings", badge: "YENİ" },
      { href: "/ai-traffic", label: "AI Trafiği", icon: "rankings", badge: "YAKINDA" },
    ],
  },
  {
    title: "Sıralama, SERP ve AI",
    items: [
      { href: "/rankings", label: "Sıra Takibi", icon: "rankings" },
      { href: "/serp", label: "SERP Analizi", icon: "check", badge: "YENİ" },
      { href: "/rakip-kiyaslama", label: "Rakip Kıyaslama", icon: "gap", badge: "YENİ" },
      { href: "/harita-sira", label: "Harita Sıra Takibi", icon: "local", badge: "YENİ" },
      { href: "/geo", label: "GEO Görünürlük", icon: "geo" },
      { href: "/google-ai", label: "Google AI Özeti", icon: "geo", badge: "YAKINDA" },
      { href: "/itibar", label: "İtibar ve Yorumlar", icon: "reviews" },
    ],
  },
  {
    title: "Teknik SEO ve Backlink",
    items: [
      { href: "/audit", label: "Site Denetimi", icon: "audit", also: ["/import"] },
      { href: "/article-writer", label: "Sayfa Analizi", icon: "article" },
      { href: "/monitor", label: "Sayfa İzleme", icon: "monitor" },
      { href: "/indexing", label: "İndeksleme", icon: "indexing" },
      { href: "/backlinks", label: "Backlinkler", icon: "backlinks", also: ["/bing"] },
    ],
  },
  {
    title: "İçerik ve Raporlama",
    items: [
      { href: "/editor", label: "Yazılar ve Takvim", icon: "editor", also: ["/calendar", "/campaigns", "/feeds"] },
      { href: "/uretici", label: "Meta, Şema, Alt Metin", icon: "article", badge: "YENİ" },
      { href: "/geo/aylik", label: "Raporlar", icon: "rankings", also: ["/geo/rapor", "/geo/karsilastir"] },
    ],
  },
  {
    title: "Yönetim",
    items: [
      { href: "/project", label: "Proje Ayarları", icon: "settings" },
      { href: "/clients", label: "Müşteriler", icon: "clients" },
      { href: "/satis-taramasi", label: "Satış Taraması", icon: "geo", badge: "YENİ" },
      { href: "/integrations", label: "Bağlantılar", icon: "integrations" },
    ],
  },
];
