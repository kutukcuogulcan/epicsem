// Single source of truth for "which tools exist and how are they grouped" — shared by
// Nav.tsx (marketing site's mega-menu), the homepage's own grid, and SidebarClient.tsx (the
// app-shell's left rail). Gruplar Arvow'un sol menüsüyle aynı mantıkta: İçerik / Yerel /
// Otorite / Analiz / Yönetim.
export interface NavItem {
  href: string;
  label: string;
  icon: string;
  badge?: string;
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
      { href: "/rankings", label: "Sıralama Takibi", icon: "rankings" },
      { href: "/import", label: "Site Gezgini", icon: "import" },
      { href: "/monitor", label: "Sayfa İzleme", icon: "monitor" },
    ],
  },
  {
    title: "İçerik",
    items: [
      { href: "/editor", label: "Yazılar ve Takvim", icon: "editor" },
      { href: "/campaigns", label: "Autoblog", icon: "campaigns" },
      { href: "/keywords", label: "Anahtar Kelime Planlayıcı", icon: "keywords" },
      { href: "/feeds", label: "Beslemeler", icon: "feeds" },
      { href: "/article-writer", label: "Sayfa Analizi", icon: "article" },
    ],
  },
  {
    title: "Otorite",
    items: [
      { href: "/backlinks", label: "Backlinkler", icon: "backlinks" },
      { href: "/audit", label: "Site Denetimi", icon: "audit" },
    ],
  },
  {
    title: "Yönetim",
    items: [
      { href: "/project", label: "Proje Ayarları", icon: "settings" },
      { href: "/clients", label: "Müşteriler", icon: "clients" },
      { href: "/integrations", label: "Bağlantılar", icon: "integrations" },
      { href: "/prompts", label: "Claude Code Prompts", icon: "prompts" },
    ],
  },
];
