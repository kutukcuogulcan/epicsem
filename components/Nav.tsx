import Link from "next/link";
import { speedReady } from "@/lib/tool-guides";
import { headers } from "next/headers";
import { DEMO_EMAIL, getCurrentUser, isOpenAccessEnabled, isGuestAccount } from "@/lib/auth";
import { NAV_GROUPS } from "@/lib/nav-groups";
import { GUIDE_LINKS, guideHref } from "@/lib/help-guides";
import LogoutButton from "./LogoutButton";
import { TOOL_ICONS } from "./ToolIcons";
import MobileMenu from "./MobileMenu";

/**
 * Site-style top nav — logo, a hover mega-menu grouping every tool page (same pages
 * as before, just organized like a real product's nav instead of one flat row),
 * Pricing, and a Dashboard CTA. Pure-CSS hover dropdown (`group`/`group-hover`) so
 * this can stay a server component; no client-side interactivity needed for it.
 */
export default async function Nav() {
  const user = await getCurrentUser();
  // Açık erişimde misafir ve sahip hesabı "giriş yapmış" gibi gösterilmez (çıkış düğmesi misafire düşürür).
  const isDemoFallback = isOpenAccessEnabled() && !!user && (user.email === DEMO_EMAIL || isGuestAccount(user.email));
  // Ana sayfanın İngilizce sürümü /en: menü de İngilizce; dil düğmesi yalnızca iki ana sayfa arasında.
  const path = (await headers()).get("x-pathname") ?? "";
  const en = path === "/en" || path.startsWith("/en/");
  const home = path === "/" || path === "/en" || path === "/pricing" || path === "/en/pricing";
  const L = en
    ? { pricing: "Pricing", products: "Products", all: "Explore all tools", panel: "Dashboard", free: "Free AI check", how: "How it works", note: "7-day free trial · no credit card", login: "Log in", go: "Dashboard", start: "Start free" }
    : { pricing: "Fiyatlar", products: "Ürünler", all: "Tüm araçları keşfet", panel: "Panel", free: "Ücretsiz AI testi", how: "Nasıl çalışır", note: "7 gün ücretsiz · kart bilgisi gerekmez", login: "Giriş yap", go: "Panele git", start: "Ücretsiz başla" };

  return (
    <header className="border-b border-border bg-panel/80 backdrop-blur sticky top-0 z-20">
      <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between gap-4">
        <Link href={en ? "/en" : "/"} className="flex items-center gap-2 shrink-0">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-white text-sm font-extrabold">
            E
          </span>
          <span className="font-extrabold text-lg tracking-tight">Epicsem</span>
          <span className="text-sm font-medium text-ink/60 hidden sm:inline md:hidden lg:inline">SEO + AI görünürlük</span>
        </Link>

        <nav className="hidden md:flex items-center gap-6 whitespace-nowrap text-sm font-medium text-ink/70">
          <div className="relative group py-2">
            <button type="button" className="flex items-center gap-1 hover:text-accent transition-colors">
              {L.products}
              <svg width="10" height="10" viewBox="0 0 12 12" fill="none" className="mt-px opacity-50">
                <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-opacity duration-150 absolute left-0 top-full pt-3 z-30">
              <div className="w-[860px] whitespace-normal bg-panel border border-border rounded-xl shadow-lg shadow-ink/[0.08] overflow-hidden">
                <div className="grid grid-cols-5 gap-5 p-5">
                  {NAV_GROUPS.map((group) => (
                    <div key={group.title} className="min-w-0">
                      <div className="text-sm font-semibold text-ink/70 mb-1">{group.title}</div>
                      <div>
                        {group.items.map((item) => (
                          <Link
                            key={item.href}
                            href={en ? item.href : guideHref(item.href)}
                            className="flex items-center gap-2.5 rounded-lg py-2 px-1.5 -mx-1.5 hover:bg-muted transition-colors group/item"
                          >
                            <span className="h-9 w-9 shrink-0 rounded-lg bg-muted text-ink/70 flex items-center justify-center group-hover/item:bg-accent/10 group-hover/item:text-accent transition-colors">
                              {TOOL_ICONS[item.icon]}
                            </span>
                            <span className="min-w-0 text-sm font-medium leading-snug text-ink/80 group-hover/item:text-accent transition-colors">
                              {item.label}
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex border-t border-border">
                  <Link
                    href={en ? "/en#tum-araclar" : "/#tum-araclar"}
                    className="flex flex-1 items-center justify-between px-5 py-3 text-sm font-semibold hover:bg-muted transition-colors"
                  >
                    {L.all}
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path d="M2.5 6h7M6.5 2.5L10 6l-3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </Link>
                  {!en && (
                    <Link href="/yardim" className="flex items-center gap-2 border-l border-border px-5 py-3 text-sm font-semibold text-accent hover:bg-muted transition-colors">
                      Nasıl kullanılır?
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
          <Link href="/ai-gorunurluk-testi" className="hover:text-accent transition-colors">{L.free}</Link>
          <Link href={en ? "/en#nasil-calisir" : "/#nasil-calisir"} className="hidden lg:inline hover:text-accent transition-colors">{L.how}</Link>
          <Link href={en ? "/en/pricing" : "/pricing"} className="hover:text-accent transition-colors">{L.pricing}</Link>
        </nav>

        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          {home && (
            <Link href={path.endsWith("pricing") ? (en ? "/pricing" : "/en/pricing") : en ? "/" : "/en"} hrefLang={en ? "tr" : "en"} className="rounded-md border border-border px-2 py-1 text-xs font-semibold text-ink/70 hover:text-accent" aria-label={en ? "Türkçe sürüm" : "English version"}>
              {en ? "TR" : "EN"}
            </Link>
          )}
          {/* Not 2xl'de: 1280'de TR menünün ek bağlantılarıyla sığmıyor, "Ücretsiz başla" taşıyordu. */}
          {isDemoFallback ? (
            <div className="hidden 2xl:flex items-center gap-3 text-xs">
              <span className="text-sub font-medium">{L.note}</span>
            </div>
          ) : user ? (
            <div className="hidden lg:flex items-center gap-3 text-xs">
              <span className="text-ink/60">{user.email}</span>
              <LogoutButton />
            </div>
          ) : (
            <Link href="/login" className="hidden lg:inline text-sm text-accent hover:underline">{L.login}</Link>
          )}
          {/* Kayıtlı kullanıcıya "Panele git"; ziyaretçi ve açık erişim misafirine "Ücretsiz başla" (proje yoksa panel kuruluma, girişsizse kayıt formuna götürür). */}
          <Link
            href={user ? "/dashboard" : "/onboarding"}
            className="rounded-lg bg-accent text-white px-4 py-2 text-sm font-bold hover:opacity-90 transition-opacity"
          >
            {user && !isDemoFallback ? L.go : L.start}
          </Link>
          <MobileMenu
            label={en ? "Menu" : "Menü"}
            guides={en ? {} : GUIDE_LINKS}
            links={[
              { href: en ? "/en#tum-araclar" : "/#tum-araclar", label: L.all },
              { href: "/ai-gorunurluk-testi", label: L.free },
              ...(en ? [] : [{ href: "/ucretsiz-sira-bulucu", label: "Ücretsiz sıra bulucu" }, { href: "/ucretsiz-meta-kontrol", label: "Meta etiket kontrolü" }, { href: "/ucretsiz-robots-kontrol", label: "AI botu kontrolü" }, ...(speedReady() ? [{ href: "/ucretsiz-site-hizi", label: "Site hızı testi" }] : []), { href: "/rehber", label: "Rehberler" }, { href: "/yardim", label: "Nasıl kullanılır?" }, { href: "/karsilastirma", label: "Karşılaştırma" }]),
              { href: en ? "/en/pricing" : "/pricing", label: L.pricing },
              ...(user && !isDemoFallback ? [] : [{ href: "/login", label: L.login }]),
            ]}
          />
        </div>
      </div>
    </header>
  );
}
