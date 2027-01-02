import Link from "next/link";
import { speedReady } from "@/lib/tool-guides";
import { guideHref } from "@/lib/help-guides";
import { headers } from "next/headers";

/**
 * Simple, honest footer. /privacy and /terms are real pages (see app/privacy,
 * app/terms) — both explicitly marked as drafts pending legal review, not fabricated
 * finished documents, so linking them here isn't claiming more than is true.
 */
export default async function Footer() {
  const path = (await headers()).get("x-pathname") ?? "";
  const en = path === "/en" || path.startsWith("/en/");
  return (
    <footer className="border-t border-border mt-16">
      <div className="mx-auto max-w-6xl px-4 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-sm text-ink/60">
        <div>
          <div className="flex items-center gap-2 font-extrabold text-ink/80">
            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-accent text-white text-xs font-extrabold">
              E
            </span>
            Epicsem <span className="font-medium text-ink/60">· SEO + AI görünürlük</span>
          </div>
          <p className="mt-1 max-w-sm text-xs text-ink/60">
            {en ? "Measures your brand's visibility in ChatGPT, Gemini and Google AI Overviews answers and tells you what to do next." : "ChatGPT, Gemini ve Google AI Overviews cevaplarında markanın görünürlüğünü ölçer, sıradaki işini söyler."}
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2">
          <Link href={en ? "/en/pricing" : "/pricing"} className="hover:text-accent transition-colors">{en ? "Pricing" : "Fiyatlar"}</Link>
          {!en && <Link href="/ucretsiz-sira-bulucu" className="hover:text-accent transition-colors">Ücretsiz sıra bulucu</Link>}
          {!en && <Link href="/ucretsiz-meta-kontrol" className="hover:text-accent transition-colors">Meta etiket kontrolü</Link>}
          {!en && <Link href="/ucretsiz-robots-kontrol" className="hover:text-accent transition-colors">AI botu kontrolü</Link>}
          {!en && speedReady() && <Link href="/ucretsiz-site-hizi" className="hover:text-accent transition-colors">Site hızı testi</Link>}
          {!en && <Link href="/rehber" className="hover:text-accent transition-colors">Rehberler</Link>}
          {!en && <Link href="/yardim" className="hover:text-accent transition-colors">Nasıl kullanılır?</Link>}
          {!en && <Link href="/karsilastirma" className="hover:text-accent transition-colors">Karşılaştırma</Link>}
          <Link href={en ? "/audit" : guideHref("/audit")} className="hover:text-accent transition-colors">{en ? "Site audit" : "Site denetimi"}</Link>
          <Link href={en ? "/geo" : guideHref("/geo")} className="hover:text-accent transition-colors">{en ? "AI visibility" : "AI görünürlüğü"}</Link>
          <Link href="/ai-tracker/chatgpt" className="hover:text-accent transition-colors">{en ? "ChatGPT tracking" : "ChatGPT takibi"}</Link>
          <Link href="/ai-tracker/gemini" className="hover:text-accent transition-colors">{en ? "Gemini tracking" : "Gemini takibi"}</Link>
          <Link href="/privacy" className="hover:text-accent transition-colors">{en ? "Privacy" : "Gizlilik"}</Link>
          <Link href="/terms" className="hover:text-accent transition-colors">{en ? "Terms" : "Kullanım Şartları"}</Link>
          {!en && <Link href="/kvkk" className="hover:text-accent transition-colors">KVKK</Link>}
          {!en && <Link href="/iletisim" className="hover:text-accent transition-colors">İletişim</Link>}
          {!en && <Link href="/mesafeli-satis" className="hover:text-accent transition-colors">Mesafeli Satış ve İade</Link>}
        </nav>
      </div>
    </footer>
  );
}
