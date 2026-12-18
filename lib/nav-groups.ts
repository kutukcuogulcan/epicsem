// Single source of truth for "which tools exist and how are they grouped" — shared by
// Nav.tsx (marketing site's mega-menu), the homepage's own grid, and SidebarClient.tsx (the
// app-shell's left rail). Gruplar Arvow'un sol menüsüyle aynı mantıkta: İçerik / Yerel /
// Otorite / Analiz / Yönetim.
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
    title: "Analiz",
    items: [
      { href: "/geo", label: "GEO Görünürlük", icon: "geo" },
      { href: "/geo/aylik", label: "Raporlar", icon: "rankings", also: ["/geo/rapor", "/geo/karsilastir"] },
      { href: "/search-console", label: "Google Trafiği", icon: "rankings", badge: "YENİ" },
      { href: "/audit", label: "Site Denetimi", icon: "audit", also: ["/import"] },
      { href: "/monitor", label: "Sayfa İzleme", icon: "monitor" },
      { href: "/itibar", label: "İtibar ve Yorumlar", icon: "geo", badge: "YENİ" },
      { href: "/google-ai", label: "Google AI Özeti", icon: "geo", badge: "YAKINDA" },
      { href: "/ai-traffic", label: "AI Trafiği", icon: "rankings", badge: "YAKINDA" },
    ],
  },
  {
    title: "İçerik",
    items: [
      { href: "/editor", label: "Yazılar ve Takvim", icon: "editor", also: ["/calendar", "/campaigns", "/feeds"] },
      { href: "/keywords", label: "Anahtar Kelime Planlayıcı", icon: "keywords" },
      { href: "/article-writer", label: "Sayfa Analizi", icon: "article" },
    ],
  },
  {
    title: "Otorite",
    items: [
      { href: "/backlinks", label: "Backlinkler", icon: "backlinks" },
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
