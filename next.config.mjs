/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: false },
  // pdfkit reads its .afm font metrics from disk relative to its own package folder at
  // runtime — webpack bundling the route rewrites that path and breaks it. Keeping it
  // external means Next calls the real installed package via node_modules instead.
  serverExternalPackages: ["pdfkit"],
  // shortcut: CSP yok (inline JSON-LD ve fontlar için nonce gerekir); XSS yüzeyi büyürse ekle.
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }];
  },
  // Kaldırılan Claude Code prompt kütüphanesi: dizindeki eski adresler 404 yerine en yakın sayfaya.
  async redirects() {
    return ["/prompts", "/features/claude-code-prompts"].map((source) => ({ source, destination: "/features/seo-axo-audit", permanent: true }));
  },
  // Tarayıcılar link etiketine bakmadan /favicon.ico ister; app/icon.svg'ye yönlendir.
  async rewrites() {
    return [{ source: "/favicon.ico", destination: "/icon.svg" }];
  },
};

export default nextConfig;
