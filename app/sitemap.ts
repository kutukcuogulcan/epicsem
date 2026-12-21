import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { TRACKER_ENGINES } from "@/lib/ai-tracker-engines";
import { publishedArticles } from "@/lib/articles";
import { speedReady } from "@/lib/tool-guides";

const FEATURE_PAGES = [
  "/ai-gorunurluk-testi",
  "/ucretsiz-sira-bulucu",
  "/ucretsiz-meta-kontrol",
  "/ucretsiz-robots-kontrol",
  ...(speedReady() ? ["/ucretsiz-site-hizi"] : []),
  "/karsilastirma",
  "/rehber",
  "/features/seo-axo-audit",
  "/features/geo-visibility",
  "/features/axo-monitoring",
  "/features/bulk-import",
  "/features/content-studio",
  "/features/clients",
  "/features/claude-code-prompts",
  ...TRACKER_ENGINES.map((e) => `/ai-tracker/${e.slug}`),
  ...publishedArticles().map((a) => `/rehber/${a.slug}`),
];

const OTHER_PAGES = ["/", "/en", "/pricing", "/en/pricing", "/privacy", "/terms", "/kvkk", "/mesafeli-satis", "/iletisim"];

export default function sitemap(): MetadataRoute.Sitemap {
  const entries = [
    ...OTHER_PAGES.map((path) => ({ path, priority: path === "/" ? 1 : 0.5 })),
    ...FEATURE_PAGES.map((path) => ({ path, priority: 0.7 })),
  ];

  return entries.map(({ path, priority }) => ({
    // lastModified yok: her derlemede "bugün" yazmak yanlış sinyal (gerçek değişiklik tarihi tutulmuyor).
    url: `${SITE_URL}${path}`,
    priority,
  }));
}
