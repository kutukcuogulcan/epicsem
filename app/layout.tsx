import type { Metadata } from "next";
import localFont from "next/font/local";
// Uygulama (araç) kabuğu Arvow uygulamasıyla aynı yazı tipini kullanır: Geist (app.arvow.com'dan ölçüldü).
import { GeistSans } from "geist/font/sans";
// arvow.com's actual font is "Eudoxus Sans" by Stijn de Vries — an open-source geometric
// sans released under the SIL Open Font License (OFL), which explicitly permits self-
// hosting/bundling in a commercial site. The font used to be servable from Fontshare's
// free CDN, but Fontshare has since pulled it from their catalog, so we self-host the
// original files instead (downloaded from the font's own official source, see
// app/fonts/eudoxus-sans/LICENSE.md) via next/font/local — no external CDN dependency.
// Plus Jakarta Sans (the family Eudoxus Sans is itself built on top of, also self-hosted)
// stays as the fallback for any weight/glyph Eudoxus Sans doesn't cover.
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/plus-jakarta-sans/800.css";
import "./globals.css";
import { headers } from "next/headers";
import Nav from "@/components/Nav";
import Sidebar from "@/components/Sidebar";
import { ProjectProvider } from "@/components/ProjectProvider";
import Footer from "@/components/Footer";
import AppTopBar from "@/components/AppTopBar";
import QuotaWatcher from "@/components/QuotaWatcher";
import RefCapture from "@/components/RefCapture";
import { NAV_GROUPS } from "@/lib/nav-groups";
import { SITE_URL, SITE_NAME, DEFAULT_TITLE } from "@/lib/site";

// Organization + WebSite JSON-LD, site-wide. Deliberately minimal and honest — only
// fields that are actually true today (name, url, description). No invented founding
// date, address, or sameAs social links; see components/Footer.tsx's no-fabrication
// policy. /audit itself flags a page for missing structured data, so this app carries
// its own.
const ORG_SCHEMA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/logo.png`,
      description: "SEO, GEO/AEO ve AXO görünürlüğünü tek panelde ölçen bir denetim ve izleme aracı.",
    },
    {
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL,
    },
  ],
};

const eudoxusSans = localFont({
  src: [
    { path: "./fonts/eudoxus-sans/EudoxusSans-ExtraLight.woff2", weight: "200", style: "normal" },
    { path: "./fonts/eudoxus-sans/EudoxusSans-Light.woff2", weight: "300", style: "normal" },
    { path: "./fonts/eudoxus-sans/EudoxusSans-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/eudoxus-sans/EudoxusSans-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/eudoxus-sans/EudoxusSans-Bold.woff2", weight: "700", style: "normal" },
    { path: "./fonts/eudoxus-sans/EudoxusSans-ExtraBold.woff2", weight: "800", style: "normal" },
  ],
  variable: "--font-eudoxus",
  display: "swap",
});

// Menüde olmayan, kendi başlığı da olmayan sayfalar.
const EXTRA_TITLES: Record<string, string> = { "/login": "Giriş yap", "/reset": "Şifre sıfırla", "/onboarding": "Kurulum", "/yapilacaklar": "Yapılacaklar", "/billing": "Kullanım", "/admin": "Yönetim", "/assistant": "Asistan", "/geo/rapor": "GEO raporu", "/geo/karsilastir": "Rakip sayfası ile karşılaştır", "/ai-traffic": "AI Trafiği", "/harita-sira": "Harita Sıra Takibi", "/itibar": "İtibar ve Yorumlar", "/google-ai": "Google AI Özeti", "/clients": "Müşteriler", "/satis-taramasi": "Satış Taraması" }; // menüden kaldırılan ama adresi açık sayfalar
const NAV_TITLES = new Map(NAV_GROUPS.flatMap((g) => g.items).map((i) => [i.href, i.label]));

/** Kendi metadata'sı olmayan (istemci) sayfalarda sekme başlığı menüdeki adından; kendi başlığı olan sayfa bunu ezer. */
export async function generateMetadata(): Promise<Metadata> {
  const path = (await headers()).get("x-pathname") ?? "";
  const label = EXTRA_TITLES[path] ?? NAV_TITLES.get(path);
  return { ...metadata, title: label ? `${label} — Epicsem` : DEFAULT_TITLE };
}

const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: DEFAULT_TITLE,
  description: "Google sıralamanı ve ChatGPT, Gemini ve Google AI Overviews cevaplarındaki görünürlüğünü tek panelde ölç.",
  // Paylaşım önizlemesi (WhatsApp, LinkedIn, X): görsel app/opengraph-image.tsx'ten; başlık ve açıklama sayfanınki.
  openGraph: { type: "website", siteName: "Epicsem", locale: "tr_TR" },
  twitter: { card: "summary_large_image" },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Set by middleware.ts on every request — decides which chrome this page gets.
  // Homepage + tool pages (dashboard, audit, geo, …) get the sidebar app-shell; everything else
  // (pricing, login, legal pages) keeps the original top-nav marketing shell.
  const headersList = await headers();
  const isAppShell = headersList.get("x-shell") === "app";

  return (
    <html lang={/^\/en(\/|$)/.test(headersList.get("x-pathname") ?? "") ? "en" : "tr"} className={`${eudoxusSans.variable} ${GeistSans.variable}`}>
      <body className="font-sans">
        <RefCapture />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ORG_SCHEMA) }}
        />
        {headersList.get("x-shell") === "bare" ? (
          children
        ) : isAppShell ? (
          <ProjectProvider>
            <div className="app-shell min-h-screen flex flex-col md:flex-row">
              <Sidebar />
              <main className="app-main flex-1 min-w-0">
                <AppTopBar />
                <div className="mx-auto max-w-6xl px-4 md:px-8 py-8">{children}</div>
              </main>
              <QuotaWatcher />
            </div>
          </ProjectProvider>
        ) : (
          <div className="min-h-screen flex flex-col">
            <Nav />
            <main className="mx-auto max-w-6xl px-4 py-8 flex-1 w-full">{children}</main>
            <Footer />
          </div>
        )}
      </body>
    </html>
  );
}
