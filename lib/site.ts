// Single source of truth for the site's public URL — used by robots.ts, sitemap.ts,
// and the JSON-LD structured data. Falls back to the current Render URL so nothing
// breaks before a custom domain is set; once one is, set NEXT_PUBLIC_SITE_URL and
// every generated URL (sitemap, robots, schema) follows automatically.
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "https://epicsem-web.onrender.com";

export const SITE_NAME = "Epicsem";
// Deliberately a placeholder, not a real address — this project's policy (see
// components/Footer.tsx) is to never fabricate legal/company details on public pages.
// Replace with a real support/contact address before treating /privacy or /terms as final.
export const CONTACT_EMAIL = "destek@epicsem.com";

// Şirket kimliği (KVKK aydınlatma, mesafeli satış). Bilinmeyen alan null kalır ve sayfada [NEEDS: …] görünür;
// uydurma unvan/adres yazılmaz. Doldurulunca tüm yasal sayfalar güncellenir.
export const COMPANY: Record<"unvan" | "adres" | "vergi" | "mersis" | "telefon" | "kep", string | null> = {
  unvan: null,
  adres: null,
  vergi: null,
  mersis: null,
  telefon: null,
  kep: null,
};
const COMPANY_LABEL = { unvan: "şirket unvanı", adres: "şirket adresi", vergi: "vergi dairesi ve numarası", mersis: "MERSİS numarası", telefon: "telefon", kep: "KEP adresi" };
export const company = (k: keyof typeof COMPANY) => COMPANY[k] ?? `[NEEDS: ${COMPANY_LABEL[k]}]`;

/** Kendi başlığı olmayan sayfaların varsayılan başlığı (app/layout.tsx, components/PageTitle.tsx). */
export const DEFAULT_TITLE = "Epicsem — SEO ve AI görünürlük (GEO) aracı";
