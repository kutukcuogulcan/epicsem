import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { TRACKER_ENGINES } from "@/lib/ai-tracker-engines";

// All of these are reachable with no login (open-access/demo mode — see lib/auth.ts's
// isOpenAccessEnabled), so they're all real, crawlable pages worth listing. /login is
// left out — an auth form has no indexable content of its own.
const TOOL_PAGES = [
  "/audit",
  "/geo",
  "/article-writer",
  "/monitor",
  "/campaigns",
  "/import",
  "/content",
  "/clients",
  "/prompts",
];

const FEATURE_PAGES = [
  "/ai-gorunurluk-testi",
  "/features/seo-axo-audit",
  "/features/geo-visibility",
  "/features/axo-monitoring",
  "/features/bulk-import",
  "/features/content-studio",
  "/features/clients",
  "/features/claude-code-prompts",
  ...TRACKER_ENGINES.map((e) => `/ai-tracker/${e.slug}`),
];

const OTHER_PAGES = ["/", "/en", "/pricing", "/en/pricing", "/privacy", "/terms"];

export default function sitemap(): MetadataRoute.Sitemap {
  const entries = [
    ...OTHER_PAGES.map((path) => ({ path, priority: path === "/" ? 1 : 0.5 })),
    ...TOOL_PAGES.map((path) => ({ path, priority: 0.9 })),
    ...FEATURE_PAGES.map((path) => ({ path, priority: 0.7 })),
  ];

  return entries.map(({ path, priority }) => ({
    // lastModified yok: her derlemede "bugün" yazmak yanlış sinyal (gerçek değişiklik tarihi tutulmuyor).
    url: `${SITE_URL}${path}`,
    priority,
  }));
}
