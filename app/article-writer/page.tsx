"use client";

import { useEffect, useState } from "react";
import type { ArticleAuditResult, ArticleSchemaStatus } from "@/types";
import { PageHeader } from "@/components/ui";
import UsageMeter from "@/components/UsageMeter";
import PromptBlock from "@/components/PromptBlock";
import GaugeStatCard from "@/components/GaugeStatCard";
import { useProject } from "@/components/ProjectProvider";
import { ErrorBlock } from "@/components/ui";

const SCHEMA_STATUS_LABEL: Record<ArticleSchemaStatus, string> = {
  "present-valid": "Mevcut ve doğru",
  "present-mismatch": "Mevcut ama uyumsuz",
  missing: "Eksik",
  "not-applicable": "Bu sayfa için geçerli değil",
};

function SchemaStatusBadge({ status }: { status: ArticleSchemaStatus }) {
  const cls =
    status === "present-valid"
      ? "bg-seo/10 text-seo-ink"
      : status === "missing"
      ? "bg-danger/10 text-danger-ink"
      : status === "present-mismatch"
      ? "bg-warn/10 text-warn-ink"
      : "bg-muted text-ink/60";
  return <span className={`text-xs font-medium rounded-full px-2.5 py-1 ${cls}`}>{SCHEMA_STATUS_LABEL[status]}</span>;
}

export default function ArticleWriterPage() {
  const [url, setUrl] = useState("");
  const { project } = useProject();
  useEffect(() => {
    if (project) setUrl(`https://${project.domain}`);
  }, [project?.domain]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ArticleAuditResult | null>(null);

  async function runAnalysis(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) {
      setError("Denetlenecek bir sayfa URL'i girin.");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/article-writer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      if (res.status === 401) {
        window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Analiz başarısız oldu");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bir şeyler ters gitti");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Bu sayfa nasıl daha iyi olur?"
        description="Tek bir sayfayı yapay zekâyla derinlemesine inceler: title, meta, görsel alt metni, iç link fırsatları, şema; ve boşluklara göre somut yazı önerileri çıkarır. Her analiz 1 içerik kotası kullanır."
        actions={<UsageMeter metric="contentGenerations" />}
      />

      <form onSubmit={runAnalysis} className="flex gap-3">
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="example.com/blog/bir-yazi"
          required
          className="flex-1 rounded-lg bg-panel border border-border px-4 py-2.5 text-sm outline-none focus:border-accent"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-accent text-white px-5 py-2.5 text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {loading ? "Analiz ediliyor…" : "Analizi başlat"}
        </button>
      </form>

      <ErrorBlock message={error} />

      {result && (
        <div className="space-y-8">
          {result.demoMode && (
            <div className="card border-warn/40 text-warn-ink text-sm">
              Demo modu — gerçek bir model API anahtarı bağlı değil, aşağıdaki öneriler [DEMO DATA] olarak işaretlendi.
            </div>
          )}

          <div className="card space-y-1 text-sm text-ink/60">
            <div><span className="text-ink/60">URL:</span> {result.url}</div>
            <div><span className="text-ink/60">Sayfa tipi:</span> {result.pageType || "—"}</div>
            <div><span className="text-ink/60">Arama niyeti:</span> {result.searchIntent || "—"}</div>
            <div><span className="text-ink/60">Hedef anahtar kelime:</span> {result.targetKeyword || "—"}</div>
            <div><span className="text-ink/60">Model:</span> {result.model}</div>
          </div>

          <div className="card space-y-3">
            <h2 className="font-medium">1. Sayfa Başlığı (Title)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg bg-muted p-3">
                <div className="text-xs text-ink/60 mb-1">Mevcut ({result.title.currentLength} karakter)</div>
                <div>{result.title.current || "(boş)"}</div>
              </div>
              <div className="rounded-lg bg-accent/[0.06] border border-accent/20 p-3">
                <div className="text-xs text-accent/70 mb-1">Önerilen ({result.title.suggestedLength} karakter)</div>
                <div>{result.title.suggested || "—"}</div>
              </div>
            </div>
            {result.title.why && <p className="text-sm text-ink/60">→ {result.title.why}</p>}
          </div>

          <div className="card space-y-3">
            <h2 className="font-medium">2. Meta Açıklaması</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg bg-muted p-3">
                <div className="text-xs text-ink/60 mb-1">Mevcut</div>
                <div>{result.metaDescription.current || "(boş)"}</div>
              </div>
              <div className="rounded-lg bg-accent/[0.06] border border-accent/20 p-3">
                <div className="text-xs text-accent/70 mb-1">Önerilen</div>
                <div>{result.metaDescription.suggested || "—"}</div>
              </div>
            </div>
            {result.metaDescription.why && <p className="text-sm text-ink/60">→ {result.metaDescription.why}</p>}
          </div>

          <div className="card space-y-3">
            <h2 className="font-medium">3. Canonical URL</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg bg-muted p-3">
                <div className="text-xs text-ink/60 mb-1">Mevcut</div>
                <div>{result.canonical.current || "(yok)"}</div>
              </div>
              <div className="rounded-lg bg-accent/[0.06] border border-accent/20 p-3">
                <div className="text-xs text-accent/70 mb-1">Önerilen</div>
                <div>{result.canonical.suggested || "—"}</div>
              </div>
            </div>
            {result.canonical.why && <p className="text-sm text-ink/60">→ {result.canonical.why}</p>}
          </div>

          <div className="card space-y-3">
            <h2 className="font-medium">
              4. Görsel Alt Metinleri
              <span className="ml-2 text-xs font-normal text-ink/60">
                {result.imagesTotal} görsel bulundu{result.imagesSkipped > 0 ? `, ${result.imagesSkipped} tanesi atlandı` : ""}
              </span>
            </h2>
            {result.imageAlts.length === 0 ? (
              <p className="text-sm text-ink/60">Sorun bulunamadı — tüm görsellerin alt metni uygun görünüyor.</p>
            ) : (
              <div className="space-y-2">
                {result.imageAlts.map((img, i) => (
                  <div key={i} className="rounded-lg bg-muted p-3 text-sm space-y-1">
                    <div className="text-xs text-ink/60 truncate">{img.src}</div>
                    <div><span className="text-ink/60">Mevcut:</span> {img.currentAlt || "(eksik)"}</div>
                    <div className="text-accent">→ {img.suggestedAlt}</div>
                    {img.why && <div className="text-xs text-ink/60">{img.why}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card space-y-3">
            <h2 className="font-medium">5. Internal Linkler</h2>
            {result.linkIssues.length > 0 && (
              <div className="space-y-2">
                <div className="text-sm font-medium text-ink/70">Mevcut linklerde sorun</div>
                {result.linkIssues.map((link, i) => (
                  <div key={i} className="rounded-lg bg-muted p-3 text-sm space-y-1">
                    <div><span className="text-ink/60">Anchor:</span> "{link.anchorText}" → {link.targetUrl}</div>
                    <div className="text-warn-ink">{link.issue}</div>
                    <div className="text-accent">→ önerilen: "{link.suggestedAnchor}"</div>
                  </div>
                ))}
              </div>
            )}
            {result.missingLinks.length > 0 && (
              <div className="space-y-2">
                <div className="text-sm font-medium text-ink/70">Kaçırılmış link fırsatları</div>
                {result.missingLinks.map((link, i) => (
                  <div key={i} className="rounded-lg bg-accent/[0.06] border border-accent/20 p-3 text-sm space-y-1">
                    <div className="italic text-ink/60">"…{link.context}…"</div>
                    <div><span className="text-ink/60">Önerilen anchor:</span> "{link.suggestedAnchor}" → {link.suggestedTargetUrlPattern}</div>
                    {link.why && <div className="text-xs text-ink/60">{link.why}</div>}
                  </div>
                ))}
              </div>
            )}
            {result.linkIssues.length === 0 && result.missingLinks.length === 0 && (
              <p className="text-sm text-ink/60">Sorun veya kaçırılmış fırsat bulunamadı.</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="card space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-medium">6. FAQ Schema</h2>
                <SchemaStatusBadge status={result.faqSchema.status} />
              </div>
              {result.faqSchema.note && <p className="text-sm text-ink/60">{result.faqSchema.note}</p>}
              {result.faqSchema.jsonLd && (
                <PromptBlock title="FAQPage JSON-LD" prompt={result.faqSchema.jsonLd} bare />
              )}
            </div>
            <div className="card space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-medium">7. Article Schema</h2>
                <SchemaStatusBadge status={result.articleSchema.status} />
              </div>
              {result.articleSchema.note && <p className="text-sm text-ink/60">{result.articleSchema.note}</p>}
              {result.articleSchema.jsonLd && (
                <PromptBlock title="Article JSON-LD" prompt={result.articleSchema.jsonLd} bare />
              )}
            </div>
          </div>

          {result.articleRecommendations.length > 0 && (
            <div className="space-y-3">
              <div>
                <h2 className="font-medium">8. Makale Önerileri</h2>
                <p className="text-sm text-ink/60">Yukarıda bulunan boşluklara dayanarak — uydurma konu değil.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {result.articleRecommendations.map((rec, i) => (
                  <div key={i} className="card space-y-2">
                    <div className="font-medium text-sm">{rec.title}</div>
                    <div className="text-xs text-ink/60">Hedef kelime: {rec.targetKeyword}</div>
                    <p className="text-sm text-ink/60">{rec.angle}</p>
                    <ul className="text-sm text-ink/60 list-disc pl-4 space-y-0.5">
                      {rec.outline.map((o, j) => (
                        <li key={j}>{o}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.priorityActions.length > 0 && (
            <div className="card space-y-2">
              <h2 className="font-medium">9. Öncelik Sırası</h2>
              <ol className="space-y-1.5 text-sm">
                {result.priorityActions.map((action, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="shrink-0 w-5 h-5 rounded-full bg-muted text-ink/60 text-xs font-medium flex items-center justify-center">
                      {i + 1}
                    </span>
                    <span>{action}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {result.contentChecks?.length ? (
            <div className="card space-y-2">
              <h2 className="font-medium">İçerik kontrolleri</h2>
              <p className="text-sm text-ink/60 -mt-1">
                Sayfanın kendi metnine göre. Çelişki ancak sayfadan alıntıyla gösterilebiliyorsa sayılır; karar verilemeyenler &quot;belirsiz&quot; kalır.
              </p>
              <ul className="divide-y divide-border text-sm">
                {[...result.contentChecks]
                  .sort((a, b) => Number(a.ok !== false) - Number(b.ok !== false))
                  .map((c) => (
                    <li key={c.key} className="flex gap-3 py-2">
                      <span
                        className={`shrink-0 w-16 rounded px-1.5 py-0.5 text-center text-xs font-medium ${c.ok === false ? "bg-danger/10 text-danger-ink" : c.ok ? "bg-seo/10 text-seo-ink" : "bg-muted text-ink/60"}`}
                      >
                        {c.ok === false ? "Eksik" : c.ok ? "Var" : "Belirsiz"}
                      </span>
                      <div className="min-w-0">
                        <div className={c.ok === false ? "font-medium" : ""}>{c.label}</div>
                        {c.evidence && <div className="text-xs text-ink/60">{c.evidence}</div>}
                        {c.fix && <div className="mt-0.5 text-xs text-ink">Öneri: {c.fix}</div>}
                      </div>
                    </li>
                  ))}
              </ul>
            </div>
          ) : null}

          <div className="space-y-3">
            <div>
              <h2 className="font-medium">10. AI Citability Score &amp; GEO Rewrite</h2>
              <p className="text-sm text-ink/60">
                AI motorlarının bu sayfadan doğrudan bir cevap alıntılayıp alıntılayamayacağını ölçer — sadece
                sayfanın gerçek yapısına dayanır.
              </p>
            </div>

            <GaugeStatCard
              label="AI Citability Score"
              score={result.citabilityScore}
              description="AI motorları bu sayfadan bir snippet'i ne kadar kolay alıntılayabilir"
              tone={result.citabilityScore >= 70 ? "seo" : result.citabilityScore >= 40 ? "warn" : "danger"}
            />


            {result.citabilityWeaknesses.length > 0 && (
              <div className="card space-y-2">
                <div className="font-medium text-sm">Yapısal eksikler</div>
                <div className="space-y-2">
                  {result.citabilityWeaknesses.map((w, i) => (
                    <div key={i} className="rounded-lg bg-muted p-3 text-sm space-y-0.5">
                      <div className="font-medium">{w.issue}</div>
                      <div className="text-xs text-ink/60">{w.why}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.geoRewrite && (
              <PromptBlock
                title="GEO-Optimized Rewrite"
                description="Sayfanın kendi gerçek içeriği, AI motorlarının doğrudan alıntılayabileceği şekilde yeniden düzenlendi — sayfada olmayan bir gerçek gerektiğinde [NEEDS: ...] olarak işaretlendi."
                prompt={result.geoRewrite}
              />
            )}

            {result.citationSuggestions.length > 0 && (
              <div className="card space-y-2">
                <div className="font-medium text-sm">Alıntı kaynağı önerileri</div>
                <p className="text-xs text-ink/60 -mt-1">
                  Bunlar gerçek veri değil — hangi türden bir kaynağı/veriyi bulup eklemen gerektiğine dair öneriler.
                </p>
                <ul className="text-sm text-ink/60 list-disc pl-4 space-y-1">
                  {result.citationSuggestions.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}


    </div>
  );
}
