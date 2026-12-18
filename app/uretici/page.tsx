"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BTN1, BTN2, Card, CardHeader, ErrorBlock, INPUT, PageHeader } from "@/components/ui";
import { useProject } from "@/components/ProjectProvider";
import type { GenResult } from "@/lib/seo-generators";

interface Candidate { url: string; missingTitle: boolean; missingMeta: boolean; missingSchema: boolean; missingAlt: number }

const path = (u: string) => u.replace(/^https?:\/\/[^/]+/, "") || "/";
const tag = "rounded-md bg-warn/10 px-1.5 py-0.5 text-[11px] font-medium text-warn-ink";

function Copy({ text, label = "Kopyala" }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" className={`${BTN2} shrink-0`} onClick={() => navigator.clipboard?.writeText(text).then(() => (setOk(true), setTimeout(() => setOk(false), 1500))).catch(() => undefined)}>
      {ok ? "Kopyalandı ✓" : label}
    </button>
  );
}

function Field({ label, current, suggested, max }: { label: string; current: string | null; suggested: string; max: number }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-medium text-sub">{label} <span className="tabular-nums">({suggested.length}/{max})</span></div>
        {suggested && <Copy text={suggested} />}
      </div>
      <p className="mt-1 text-sm text-ink">{suggested || "—"}</p>
      <p className="mt-0.5 text-xs text-sub">Şu an: {current || "yok"}</p>
    </div>
  );
}

function ResultCard({ r }: { r: GenResult }) {
  const jsonLd = r.schema ? `<script type="application/ld+json">\n${JSON.stringify(r.schema, null, 2)}\n</script>` : "";
  const altHtml = r.alts.map((a) => `${a.src}\nalt="${a.alt.replace(/"/g, "&quot;")}"`).join("\n\n");
  return (
    <Card>
      <CardHeader title={path(r.url)} subtitle={r.url} />
      <div className="mt-4 space-y-5">
        <Field label="Meta başlık (title)" current={r.title.current} suggested={r.title.suggested} max={60} />
        <Field label="Meta açıklama" current={r.metaDescription.current} suggested={r.metaDescription.suggested} max={160} />
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-medium text-sub">
              Şema (JSON-LD){r.schemaType ? ` · ${r.schemaType}` : ""}
              {r.existingSchemaTypes.length > 0 && <span> · sayfada olan: {r.existingSchemaTypes.join(", ")}</span>}
            </div>
            {jsonLd && <Copy text={jsonLd} />}
          </div>
          {jsonLd ? (
            <>
              <pre className="mt-1 max-h-72 overflow-auto rounded-lg bg-muted p-3 text-[11px] leading-relaxed">{jsonLd}</pre>
              <p className="mt-1 text-xs text-sub">Sayfanın &lt;head&gt; bölümüne yapıştır. &quot;[NEEDS: …]&quot; yazan alanları kendi bilginle doldur; ardından Google Zengin Sonuç Testi ile kontrol et.</p>
            </>
          ) : (
            <p className="mt-1 text-sm text-sub">Bu sayfa için uygun şema üretilemedi.</p>
          )}
        </div>
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-medium text-sub">Görsel alt metinleri · {r.imagesMissingAlt} görselde alt yok</div>
            {r.alts.length > 0 && <Copy text={altHtml} label="Hepsini kopyala" />}
          </div>
          {r.alts.length ? (
            <ul className="mt-1 divide-y divide-border text-sm">
              {r.alts.map((a) => (
                <li key={a.src} className="flex items-center gap-3 py-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.src} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded object-cover bg-muted" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs text-sub">{a.src.split("/").pop()}</div>
                    <div className="text-ink">{a.alt || <span className="text-sub">(süs görseli: alt=&quot;&quot; bırak)</span>}</div>
                  </div>
                  <Copy text={a.alt} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-sub">{r.imagesMissingAlt ? "Alt metin üretilemedi." : "Tüm görsellerde alt metni var."}</p>
          )}
        </div>
      </div>
    </Card>
  );
}

/** Meta, şema ve alt metin üretici: tek sayfa ya da Site Denetimi'nin eksik bulduğu sayfalar için. */
export default function GeneratorPage() {
  const { project } = useProject();
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [results, setResults] = useState<GenResult[]>([]);
  const [cands, setCands] = useState<{ crawledAt: string | null; pages: Candidate[] } | null>(null);

  useEffect(() => {
    if (!project?.domain) return;
    fetch(`/api/generators?host=${encodeURIComponent(project.domain)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setCands)
      .catch(() => undefined);
  }, [project?.domain]);

  async function gen(u: string) {
    u = u.trim();
    if (!u || busy) return;
    setBusy(u);
    setErr(null);
    try {
      const r = await fetch("/api/generators", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: u }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Üretim başarısız");
      setResults((x) => [d, ...x.filter((y) => y.url !== d.url)]);
      window.dispatchEvent(new Event("epicsem:usage-changed"));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Üretim başarısız");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Meta, şema ve alt metin üretici" description="Sayfayı okur; tıklatan meta başlık ve açıklama, sayfaya uygun JSON-LD şema ve alt metni olmayan görseller için açıklama yazar. Kopyalayıp sitene yapıştır." />
      <Card>
        <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => (e.preventDefault(), gen(url))}>
          <label htmlFor="gen-url" className="sr-only">Sayfa adresi</label>
          <input id="gen-url" className={INPUT} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://siteniz.com/sayfa" />
          <button type="submit" className={`${BTN1} h-9 justify-center sm:w-36`} disabled={!!busy || url.trim().length < 3}>
            {busy === url.trim() ? "Üretiliyor…" : "Üret"}
          </button>
        </form>
        <p className="mt-2 text-xs text-sub">Her sayfa 1 içerik üretim hakkı kullanır. Sayfada olmayan bilgi (fiyat, adres, puan) uydurulmaz; &quot;[NEEDS: …]&quot; olarak bırakılır.</p>
      </Card>
      {err && <ErrorBlock message={err} />}
      {results.map((r) => <ResultCard key={r.url} r={r} />)}
      {project && cands && (
        <Card>
          <CardHeader title="Eksiği olan sayfalar" subtitle={cands.crawledAt ? `${project.domain} · son site taraması ${new Date(cands.crawledAt).toLocaleDateString("tr-TR")}` : project.domain} />
          {cands.pages.length ? (
            <ul className="mt-2 divide-y divide-border text-sm">
              {cands.pages.map((p) => (
                <li key={p.url} className="flex flex-wrap items-center gap-2 py-2.5">
                  <span className="min-w-0 flex-1 truncate" title={p.url}>{path(p.url)}</span>
                  {p.missingTitle && <span className={tag}>Başlık yok</span>}
                  {p.missingMeta && <span className={tag}>Meta yok</span>}
                  {p.missingSchema && <span className={tag}>Şema yok</span>}
                  {p.missingAlt > 0 && <span className={tag}>{p.missingAlt} görselde alt yok</span>}
                  <button type="button" className={BTN2} disabled={!!busy} onClick={() => gen(p.url)}>
                    {busy === p.url ? "Üretiliyor…" : results.some((r) => r.url === p.url) ? "Yeniden üret" : "Üret"}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-sub">
              {cands.crawledAt ? "Son taramada meta, şema ya da alt metni eksik sayfa bulunmadı." : <>Henüz site taraması yok. <Link href="/audit" className="font-medium text-accent hover:underline">Site Denetimi</Link>&apos;nden sitenin tamamını tara; eksik sayfalar burada listelenir.</>}
            </p>
          )}
        </Card>
      )}
    </div>
  );
}
