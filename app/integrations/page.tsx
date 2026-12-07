"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ToolPageHeader from "@/components/ToolPageHeader";
import { PROVIDERS, type ProviderDef, type ProviderId } from "@/lib/integration-providers";
import { Drawer } from "@/components/ui";

interface Row {
  provider: string;
  config: Record<string, string>;
  secretsMasked: Record<string, string>;
  updatedAt: string;
}

const GROUPS: { title: string; ids: ProviderId[]; ownerOnly?: boolean; note?: string }[] = [
  {
    title: "Yapay zekâ motorları",
    ids: ["anthropic", "openai", "google_ai", "perplexity"],
    ownerOnly: true,
    note: "Uygulamanın tamamında kullanılır (AI yazma, öneriler, GEO testleri). Anahtar sunucuda saklanır, kaydedince hemen devreye girer; Render'daki değerin önüne geçer.",
  },
  { title: "Analitik", ids: ["google_analytics"] },
  { title: "Arama verisi", ids: ["serpapi", "google_ads", "serpbear"] },
  { title: "İndeksleme", ids: ["indexnow", "bing"] },
  { title: "Performans ve görsel", ids: ["google_psi", "ogimg"] },
];

const LOGO: Record<ProviderId, { bg: string; t: string }> = {
  serpapi: { bg: "bg-[#0f9d58]", t: "S" },
  google_ads: { bg: "bg-[#4285f4]", t: "G" },
  google_analytics: { bg: "bg-[#e37400]", t: "GA" },
  serpbear: { bg: "bg-[#7c5cff]", t: "SB" },
  indexnow: { bg: "bg-[#0a7aff]", t: "IN" },
  bing: { bg: "bg-[#008373]", t: "B" },
  google_psi: { bg: "bg-[#f4b400]", t: "PS" },
  ogimg: { bg: "bg-[#ec4899]", t: "OG" },
  ahrefs: { bg: "bg-[#ff8800]", t: "A" },
  anthropic: { bg: "bg-[#d97757]", t: "C" },
  openai: { bg: "bg-[#0a0d12]", t: "AI" },
  google_ai: { bg: "bg-[#4285f4]", t: "G" },
  perplexity: { bg: "bg-[#20808d]", t: "P" },
};

export default function IntegrationsPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [envSerp, setEnvSerp] = useState(false);
  const [sharedDemo, setSharedDemo] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [open, setOpen] = useState<ProviderDef | null>(null);

  async function refresh() {
    const r = await fetch("/api/integrations");
    if (r.status === 401) {
      window.location.href = "/login?next=/integrations";
      return;
    }
    const d = await r.json();
    setRows(d.integrations ?? []);
    setEnvSerp(!!d.envSerpApi);
    setSharedDemo(!!d.sharedDemo);
    setIsOwner(!!d.isOwner);
  }
  useEffect(() => {
    refresh();
  }, []);

  const rowOf = (id: string) => rows?.find((r) => r.provider === id);
  const connected = (rows ?? []).filter((r) => r.config._status === "ok").length;

  return (
    <div className="space-y-8">
      <ToolPageHeader
        breadcrumbLabel="Entegrasyonlar"
        title="Bağlantılar"
        body="Bütün bağlantılar burada: sitene yayın, indeksleme ve veri servisleri. Hiçbiri zorunlu değil; bağlı olmayanlarda Epicsem'in ücretsiz yerleşik yöntemi çalışır."
      />

      {/* Site bağlantıları: kendi ekranı olan bağlantılar menüde ayrı durmasın, tek yerden açılsın. */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Siten</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { href: "/content", t: "Yayın hedefleri", b: "WordPress ya da Shopify'ı bağla; yazılar tek tıkla yayınlansın." },
            { href: "/indexing", t: "URL indeksleme", b: "Yeni ve güncellenen sayfaları arama motorlarına bildir." },
            { href: "/bing", t: "Bing Webmaster", b: "Bing verisi ve sayfa bazlı backlinkler." },
          ].map((x) => (
            <Link key={x.href} href={x.href} className="rounded-2xl border border-border bg-panel p-4 transition hover:border-accent/40">
              <div className="text-sm font-medium">{x.t} →</div>
              <p className="mt-1 text-xs text-ink/60">{x.b}</p>
            </Link>
          ))}
        </div>
      </section>

      {sharedDemo && (
        <div className="rounded-2xl border border-warn/30 bg-warn/5 p-4 text-sm leading-6 text-ink/70">
          <strong>Ortak ziyaretçi hesabındasın.</strong> Tarayıcı çerezleri kapalı ya da otomatik bir araçla geldiğin için kendi çalışma alanın açılmadı; ortak hesapta anahtar kaydedilemez. Siteyi çerezlere izin veren bir tarayıcıda aç.
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Bağlı servis", `${connected} / ${PROVIDERS.length}`],
          ["Ücretsiz kullanılabilen", String(PROVIDERS.filter((p) => !p.appWide).length)],
          ["Hata veren", String((rows ?? []).filter((r) => r.config._status === "error").length)],
          ["Son güncelleme", rows?.length ? new Date(rows.map((r) => r.updatedAt).sort().pop()!).toLocaleDateString("tr-TR") : "—"],
        ].map(([l, v]) => (
          <div key={l} className="rounded-2xl border border-border bg-panel shadow-[0_1px_2px_rgba(13,18,28,0.05)] p-4">
            <div className="text-xs text-ink/60">{l}</div>
            <div className="text-2xl font-medium tabular-nums">{v}</div>
          </div>
        ))}
      </div>

      {GROUPS.filter((g) => !g.ownerOnly || isOwner).map((g) => (
        <section key={g.title} className="space-y-3">
          <h2 className="text-xs font-medium uppercase tracking-wide text-ink/60">{g.title}</h2>
          {g.note && <p className="-mt-1 text-xs text-sub">{g.note}</p>}
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {g.ids.map((id) => {
              const p = PROVIDERS.find((x) => x.id === id)!;
              const r = rowOf(id);
              const status = r?.config._status;
              const viaEnv = id === "serpapi" && !r && envSerp;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setOpen(p)}
                  className="group flex flex-col gap-3 rounded-2xl border border-border bg-panel shadow-[0_1px_2px_rgba(13,18,28,0.05)] p-5 text-left transition hover:border-accent/40 hover:shadow-[0_8px_30px_-12px_rgba(93,22,255,0.25)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl text-xs font-medium text-white ${LOGO[id].bg}`}>{LOGO[id].t}</div>
                      <div>
                        <div className="font-medium">{p.name}</div>
                        <div className="text-xs text-ink/60">{p.price}</div>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                        status === "ok" || viaEnv ? "bg-seo/10 text-seo-ink" : status === "error" ? "bg-danger/10 text-danger-ink" : "bg-muted text-ink/60"
                      }`}
                    >
                      {status === "ok" ? "Bağlı" : viaEnv ? "Sistem anahtarı" : status === "error" ? "Hata" : "Bağlı değil"}
                    </span>
                  </div>
                  <p className="text-sm leading-6 text-ink/60">{p.tagline}</p>
                  {r?.config._message && <p className={`text-xs ${status === "ok" ? "text-seo-ink" : "text-danger-ink"}`}>{r.config._message}</p>}
                  <div className="mt-auto flex flex-wrap gap-1.5">
                    {p.usedIn.map((u) => (
                      <span key={u} className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-ink/60">
                        {u}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      <p className="text-xs text-ink/60">
        Anahtarlar şifreli bağlantı üzerinden sunucuda saklanır ve sana yalnızca son 4 hanesi gösterilir. Anahtarlarını kimseyle paylaşma; gerektiğinde servisin kendi panelinden yenileyebilirsin.
      </p>

      {open && <ProviderDrawer p={open} row={rowOf(open.id)} onClose={() => setOpen(null)} onSaved={refresh} />}

    </div>
  );
}

function ProviderDrawer({ p, row, onClose, onSaved }: { p: ProviderDef; row?: Row; onClose: () => void; onSaved: () => Promise<void> | void }) {
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(p.fields.filter((f) => !f.secret).map((f) => [f.key, row?.config[f.key] ?? ""])));
  const [secs, setSecs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ ok: boolean; text: string } | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setRes(null);
    try {
      const r = await fetch("/api/integrations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider: p.id, config: vals, secrets: secs }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Kaydedilemedi");
      setRes({ ok: d.ok, text: d.message });
      setSecs({});
      await onSaved();
    } catch (err) {
      setRes({ ok: false, text: err instanceof Error ? err.message : "Kaydedilemedi" });
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    await fetch(`/api/integrations?provider=${p.id}`, { method: "DELETE" });
    await onSaved();
    setBusy(false);
    onClose();
  }

  return (
    <Drawer isOpen onClose={onClose} panelClassName="flex h-full w-screen max-w-md flex-col border-l border-border bg-panel shadow-2xl animate-[pop-in_0.25s_ease-out]" raw as="form" onSubmit={save} header={<div className="min-w-0">
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-ink/60">Entegrasyon</div>
            <div className="font-medium">{p.name}</div>
          </div>
</div>}>
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          <p className="text-sm leading-6 text-ink/65">{p.tagline}</p>
          <ol className="space-y-2 rounded-xl bg-muted/60 p-4 text-[13px] leading-5 text-ink/70">
            {p.steps.map((s, i) => (
              <li key={i} className="flex gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/10 text-xs font-medium text-accent">{i + 1}</span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
          <div className="flex gap-3 text-xs font-medium">
            <a href={p.signupUrl} target="_blank" rel="noreferrer" className="text-accent hover:underline">
              Hesap / anahtar al ↗
            </a>
            <a href={p.docsUrl} target="_blank" rel="noreferrer" className="text-ink/60 hover:underline">
              Belgeler ↗
            </a>
          </div>
          {p.fields.map((f) => (
            <div key={f.key} className="space-y-1.5">
              <label className="text-xs font-medium uppercase tracking-wide text-ink/60">
                {f.label}
                {f.optional && <span className="ml-1 normal-case font-medium text-ink/60">(isteğe bağlı)</span>}
              </label>
              {f.secret ? (
                <input
                  type="password"
                  autoComplete="off"
                  value={secs[f.key] ?? ""}
                  onChange={(e) => setSecs((s) => ({ ...s, [f.key]: e.target.value }))}
                  placeholder={row?.secretsMasked[f.key] ? `Kayıtlı: ${row.secretsMasked[f.key]} — değiştirmek için yaz` : f.placeholder}
                  className="w-full rounded-xl border border-border bg-muted px-3 py-2.5 text-sm outline-none focus:border-accent"
                />
              ) : (
                <input
                  value={vals[f.key] ?? ""}
                  onChange={(e) => setVals((v) => ({ ...v, [f.key]: e.target.value }))}
                  placeholder={f.placeholder}
                  className="w-full rounded-xl border border-border bg-muted px-3 py-2.5 text-sm outline-none focus:border-accent"
                />
              )}
              {f.help && <p className="text-xs leading-4 text-ink/60">{f.help}</p>}
            </div>
          ))}
          {p.id === "indexnow" && row?.config.key && row.config.siteUrl && (
            <div className="rounded-xl border border-accent/20 bg-accent/5 p-3 text-[12px] leading-5 text-ink/70">
              Sitene şu dosyayı koy: <code className="break-all font-medium">{row.config.siteUrl.replace(/\/+$/, "")}/{row.config.key}.txt</code>
              <br />
              İçeriği: <code className="break-all font-medium">{row.config.key}</code>
              <a
                className="mt-1 block font-medium text-accent hover:underline"
                href={`data:text/plain;charset=utf-8,${encodeURIComponent(row.config.key)}`}
                download={`${row.config.key}.txt`}
              >
                Dosyayı indir
              </a>
            </div>
          )}
          {res && <div className={`rounded-xl px-4 py-2.5 text-sm ${res.ok ? "bg-seo/5 text-seo-ink" : "bg-danger/5 text-danger-ink"}`}>{res.text}</div>}
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-border px-6 py-4">
          {row ? (
            <button type="button" onClick={remove} disabled={busy} className="text-sm font-medium text-danger-ink hover:text-danger-ink disabled:opacity-40">
              Bağlantıyı kaldır
            </button>
          ) : (
            <span />
          )}
          <button disabled={busy} className="rounded-xl bg-accent px-5 py-2 text-sm font-medium text-white disabled:opacity-50">
            {busy ? "Test ediliyor…" : "Kaydet ve test et"}
          </button>
        </div>
      </Drawer>
  );
}
