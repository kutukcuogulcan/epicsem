"use client";

import { useCallback, useEffect, useState } from "react";
import { BTN1, BTN2, Card, CardHeader, EmptyBlock, ErrorBlock, INPUT, PageHeader } from "@/components/ui";
import { fetchUsage } from "@/lib/usage-client";
import { useAgencyName } from "@/lib/use-agency-name";
import { parseFirms, type FirmReport } from "@/lib/prospect-scan";
import { ENGINE_META } from "@/lib/engine-meta";
import { SECTORS, fillSectorQuestions } from "@/lib/sector-sources";

interface Opens { sent: number; opened: { token: string; kind: string; domain: string; name: string | null; views: number; contactClicks: number; lastViewedAt: string; fresh: boolean }[] }
const fmtTime = (iso: string) => new Date(iso).toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
interface ScanRow { id: number; title: string; createdAt: string; firms: { name: string; domain: string }[]; questions: string[] }
interface Link { token: string; createdAt: string; views: number; lastViewedAt: string | null }
type Report = FirmReport & { links: Link[] };

function saveCsv(rows: string[][], name: string) {
  const cell = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const blob = new Blob(["\uFEFF" + rows.map((r) => r.map(cell).join(";")).join("\n")], { type: "text/csv;charset=utf-8" }); // BOM + ';' : Türkçe Excel doğru açsın
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${name.replace(/[^\p{L}\p{N}]+/gu, "-")}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}
const fmt = (iso: string) => new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
const shareUrl = (token: string) => `${location.origin}/paylas/${token}`;

/** Bir sektördeki firmaları aynı sorularla tarar; her firmaya "AI sizi değil rakibinizi öneriyor" linki üretir. */
export default function ProspectScanPage() {
  const [scans, setScans] = useState<ScanRow[] | null>(null);
  const [opens, setOpens] = useState<Opens | null>(null);
  const [active, setActive] = useState<{ id: number; title: string; engines: string[]; createdAt: string; reports: Report[] } | null>(null);
  const [title, setTitle] = useState("");
  const [questions, setQuestions] = useState("");
  const [firms, setFirms] = useState("");
  const [engines, setEngines] = useState<string[]>([]);
  const [agency, setAgency] = useAgencyName();
  const [contact, setContact] = useState("");
  const [whiteLabel, setWhiteLabel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [sector, setSector] = useState("");
  const [place, setPlace] = useState("");
  const [lastFill, setLastFill] = useState(""); // elle düzenlenmiş sorular yer değişince ezilmesin
  const applySector = (id: string, where: string) => {
    setSector(id);
    if (!id) return;
    const filled = fillSectorQuestions(id, where).join("\n");
    setQuestions(filled);
    setLastFill(filled);
    if (!title.trim()) setTitle(`${where.trim() ? where.trim().replace(/['’](da|de|ta|te)$/i, "") + " " : ""}${SECTORS.find((x) => x.id === id)?.label.split(" / ")[0] ?? ""}`.trim());
  };

  const loadList = useCallback(() => fetch("/api/prospect-scan").then((r) => r.json()).then((d) => { setScans(d.scans ?? []); setOpens(d.opens ?? null); window.dispatchEvent(new Event("epicsem:usage-changed")); }).catch(() => setScans([])), []);
  const open = useCallback(async (id: number) => {
    setErr(null);
    const d = await fetch(`/api/prospect-scan?id=${id}`).then((r) => r.json());
    if (d.error) return setErr(d.error);
    setActive({ id, title: d.scan.title, engines: d.scan.engines, createdAt: d.scan.createdAt, reports: d.reports });
  }, []);
  useEffect(() => {
    loadList();
    fetchUsage().then((u) => u?.engines && setEngines(u.engines.filter((e: string) => e !== "meta" && e !== "microsoft")));
  }, [loadList]);

  const qs = questions.split("\n").map((q) => q.trim()).filter(Boolean);
  const parsed = parseFirms(firms);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/prospect-scan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, questions: qs, firms }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Tarama yapılamadı");
      window.dispatchEvent(new Event("epicsem:usage-changed"));
      await Promise.all([loadList(), open(d.id)]);
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function createLink(domain: string): Promise<string | null> {
    if (!active) return null;
    const r = await fetch("/api/prospect-scan/share", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ scanId: active.id, domain, days: 30, agency: agency || undefined, contact: contact || undefined, whiteLabel: whiteLabel && !!agency }) });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error ?? "Link oluşturulamadı");
    return d.link.token;
  }

  async function linkAll() {
    if (!active) return;
    setErr(null);
    setBusy(true);
    try {
      for (const r of active.reports) if (!r.links.length) await createLink(r.firm.domain);
      await open(active.id);
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function downloadCsv() {
    if (!active) return;
    const rows = [["Firma", "Alan adı", "Anıldığı cevap", "Toplam cevap", "En çok önerilen rakip", "Rapor linki", "Açılma"]].concat(
      active.reports.map((r) => [r.firm.name, r.firm.domain, String(r.mentioned), String(r.answers), r.rivals[0]?.name ?? "", r.links[0] ? shareUrl(r.links[0].token) : "", String(r.links[0]?.views ?? "")]),
    );
    saveCsv(rows, active.title);
  }

  function downloadOpensCsv() {
    if (!opens) return;
    saveCsv(
      [["Firma", "Alan adı", "Rapor", "Açılma", "İletişime tıklama", "Son açılma", "Rapor linki"]].concat(
        opens.opened.map((o) => [o.name ?? o.domain, o.domain, o.kind === "itibar" ? "İtibar" : "Satış", String(o.views), String(o.contactClicks), new Date(o.lastViewedAt).toLocaleString("tr-TR"), shareUrl(o.token)]),
      ),
      "raporu-acanlar",
    );
  }

  async function makeLink(domain: string) {
    if (!active) return;
    setErr(null);
    try {
      const token = (await createLink(domain))!;
      await navigator.clipboard?.writeText(shareUrl(token)).catch(() => {});
      setCopied(token);
      await open(active.id);
    } catch (x) {
      setErr((x as Error).message);
    }
  }

  async function remove(id: number) {
    if (!confirm("Bu tarama silinsin mi? Oluşturulan linkler çalışmaya devam eder.")) return;
    await fetch("/api/prospect-scan", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    if (active?.id === id) setActive(null);
    loadList();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Satış Taraması"
        description="Bir sektördeki firmaları aynı sorularla AI motorlarına sor; her firmaya “AI sizi değil rakibinizi öneriyor” raporunun linkini gönder."
      />

      <form onSubmit={run} className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3">
          <label className="block text-sm">
            <span className="font-medium text-ink">Tarama adı</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="İstanbul diş klinikleri" className={`${INPUT} mt-1`} maxLength={80} />
          </label>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <label className="block">
              <span className="font-medium text-ink">Sektör paketi</span>
              <select value={sector} onChange={(e) => applySector(e.target.value, place)} className={`${INPUT} mt-1`}>
                <option value="">Soruları kendim yazacağım</option>
                {SECTORS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="font-medium text-ink">Nerede?</span>
              <input value={place} onChange={(e) => setPlace(e.target.value)} onBlur={() => sector && questions === lastFill && applySector(sector, place)} placeholder="ör. İstanbul'da" className={`${INPUT} mt-1`} maxLength={40} />
            </label>
          </div>
          <label className="block text-sm">
            <span className="font-medium text-ink">Sorular</span>
            <span className="ml-1 text-xs text-sub">her satıra bir soru, en fazla 5; müşterinin AI'a soracağı gibi yaz</span>
            <textarea value={questions} onChange={(e) => setQuestions(e.target.value)} rows={5} placeholder={"İstanbul'da en iyi diş kliniği hangisi?\nKadıköy'de implant için hangi kliniği önerirsin?"} className={`${INPUT} mt-1 h-auto py-2`} />
          </label>
        </Card>
        <Card className="space-y-3">
          <label className="block text-sm">
            <span className="font-medium text-ink">Firmalar</span>
            <span className="ml-1 text-xs text-sub">her satıra: Firma adı, alanadi.com (en fazla 30)</span>
            <textarea value={firms} onChange={(e) => setFirms(e.target.value)} rows={7} placeholder={"Örnek Klinik, ornekklinik.com\nbaskaklinik.com.tr"} className={`${INPUT} mt-1 h-auto py-2 font-mono text-xs`} />
          </label>
          <label className="inline-block cursor-pointer rounded text-xs font-medium text-ink underline underline-offset-2 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2">
            CSV dosyasından ekle
            <input type="file" accept=".csv,.txt,text/csv,text/plain" className="sr-only" onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              const buf = await f.arrayBuffer();
              // Türkçe Excel CSV'yi çoğunlukla Windows-1254 kaydeder; UTF-8 değilse ona düş.
              let text: string;
              try { text = new TextDecoder("utf-8", { fatal: true }).decode(buf); } catch { text = new TextDecoder("windows-1254").decode(buf); }
              setFirms((prev) => (prev.trim() ? `${prev.trimEnd()}\n` : "") + text.replace(/^\uFEFF/, "").trim());
            }} />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-sub">
            <span>
              {parsed.length} firma · {qs.length} soru × {engines.length || "?"} motor = <b className="text-ink/70">{qs.length * engines.length}</b> sorgu
              {engines.length > 0 && ` (${engines.map((e) => ENGINE_META[e]?.name ?? e).join(", ")})`}
            </span>
            <button type="submit" disabled={busy || !title.trim() || !qs.length || parsed.length < 2} className={BTN1}>
              {busy ? "Taranıyor… (1-2 dk)" : "Taramayı başlat"}
            </button>
          </div>
        </Card>
      </form>
      <p className="-mt-3 text-xs text-sub">Sorular bir kez sorulur, bütün firmalar aynı cevaplardan ölçülür; firma sayısı maliyeti artırmaz.</p>

      {err && <ErrorBlock message={err} />}

      {active && (
        <Card padded={false}>
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border p-5">
            <div>
              <div className="text-sm font-medium text-ink">{active.title}</div>
              <div className="text-xs text-sub">{fmt(active.createdAt)} · {active.engines.map((e) => ENGINE_META[e]?.name ?? e).join(", ")} · en az anılan üstte</div>
            </div>
            <div className="flex flex-wrap gap-2">
              <input value={agency} onChange={(e) => setAgency(e.target.value)} placeholder="Ajans adı (raporda görünür)" className={`${INPUT} w-48`} maxLength={80} />
              <input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="İletişim (tel/e-posta)" className={`${INPUT} w-48`} maxLength={120} />
              <label className="flex items-center gap-1.5 text-xs text-sub" title="Ajans adı yazılınca kullanılabilir"><input type="checkbox" checked={whiteLabel && !!agency} disabled={!agency} onChange={(e) => setWhiteLabel(e.target.checked)} />Epicsem adını gizle</label>
              <button type="button" onClick={linkAll} disabled={busy || active.reports.every((r) => r.links.length)} className={BTN2}>Eksik linkleri oluştur</button>
              <button type="button" onClick={downloadCsv} className={BTN2}>CSV indir</button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-sub">
                <tr className="border-b border-border">
                  <th className="px-5 py-2 font-medium">Firma</th>
                  <th className="px-3 py-2 font-medium">Anıldığı cevap</th>
                  <th className="px-3 py-2 font-medium">En çok önerilen rakip</th>
                  <th className="px-5 py-2 text-right font-medium">Rapor linki</th>
                </tr>
              </thead>
              <tbody>
                {[...active.reports].sort((a, b) => a.mentioned - b.mentioned).map((r) => {
                  const last = r.links[0];
                  return (
                    <tr key={r.firm.domain} className="border-b border-border last:border-0">
                      <td className="px-5 py-3">
                        <div className="font-medium text-ink">{r.firm.name}</div>
                        <div className="text-xs text-sub">{r.firm.domain}</div>
                      </td>
                      <td className={`px-3 py-3 tabular-nums ${r.mentioned ? "text-ink" : "text-danger-ink"}`}>{r.mentioned} / {r.answers}</td>
                      <td className="px-3 py-3 text-ink/80">{r.rivals[0] ? `${r.rivals[0].name} (${r.rivals[0].mentioned})` : "—"}</td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          {last && (
                            <span className="text-xs text-sub" title={last.lastViewedAt ? `Son açılış ${new Date(last.lastViewedAt).toLocaleString("tr-TR")}` : undefined}>
                              {last.views ? `${last.views} kez açıldı` : "henüz açılmadı"}
                            </span>
                          )}
                          {last && (
                            <a href={`/paylas/${last.token}`} target="_blank" rel="noreferrer" className="text-xs text-accent hover:underline">
                              {copied === last.token ? "Kopyalandı · aç" : "Aç"}
                            </a>
                          )}
                          <button type="button" onClick={() => makeLink(r.firm.domain)} className={BTN2}>{last ? "Yeni link" : "Link oluştur"}</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {opens && opens.sent > 0 && (
        <section id="raporu-acanlar" className="scroll-mt-20">
        <Card>
          <CardHeader title="Raporu açanlar" action={opens.opened.length > 0 && <button type="button" onClick={downloadOpensCsv} className={BTN2}>CSV indir</button>} />
          <p className="-mt-2 mb-2 text-xs text-sub">{opens.sent} satış/itibar linki gönderildi, {opens.opened.length} tanesi açıldı. Son açan üstte: aramak için en sıcak firmalar bunlar.</p>
          {opens.opened.length === 0 ? (
            <div className="text-sm text-sub">Henüz açılan rapor yok.</div>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {opens.opened.map((o) => (
                <li key={o.token} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2">
                  <a href={`/paylas/${o.token}`} target="_blank" rel="noreferrer" className="text-ink hover:underline">
                    {o.fresh && <span className="badge badge-pass mr-1.5">Yeni</span>}
                    {o.name ?? o.domain} <span className="text-xs text-sub">· {o.domain}{o.kind === "itibar" ? " · itibar raporu" : ""}</span>
                  </a>
                  <span className="text-xs text-sub">{o.views} kez açıldı{o.contactClicks > 0 && <b className="text-seo-ink"> · {o.contactClicks} kez iletişime tıkladı</b>} · son {fmtTime(o.lastViewedAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        </section>
      )}

      <Card>
        <CardHeader title="Geçmiş taramalar" />
        {scans === null ? (
          <div className="text-sm text-sub">Yükleniyor…</div>
        ) : scans.length === 0 ? (
          <EmptyBlock compact title="Henüz tarama yok" description="Yukarıya bir sektör sorusu ve firma listesi yazıp ilk taramayı başlat." />
        ) : (
          <ul className="divide-y divide-border text-sm">
            {scans.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2">
                <button type="button" onClick={() => open(s.id)} className={`text-left hover:underline ${active?.id === s.id ? "font-medium text-accent" : "text-ink"}`}>
                  {s.title} <span className="text-xs text-sub">· {fmt(s.createdAt)} · {s.firms.length} firma · {s.questions.length} soru</span>
                </button>
                <button type="button" onClick={() => remove(s.id)} className="text-xs text-sub hover:text-danger-ink">Sil</button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
