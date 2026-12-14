"use client";

import { useCallback, useEffect, useState } from "react";
import { BTN1, BTN2, EmptyBlock, ErrorBlock, INPUT, PageHeader } from "@/components/ui";
import { ReputationReportBody } from "@/components/tool/ReputationReportBody";
import { useAgencyName } from "@/lib/use-agency-name";
import { useProject } from "@/components/ProjectProvider";
import { fetchUsage } from "@/lib/usage-client";
import { reputationQuestions, type ReputationChange, type ReputationReport } from "@/lib/reputation";

const fmt = (iso: string) => new Date(iso).toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** İtibar ve yorumlar: AI'a markanın güvenilirliği/şikâyetleri sorulur; ne dediği ve dayandığı yorum/şikâyet siteleri. */
export default function ReputationPage() {
  const { project } = useProject();
  const [scans, setScans] = useState<{ id: number; createdAt: string }[] | null>(null);
  const [active, setActive] = useState<{ id: number; createdAt: string; report: ReputationReport; change: ReputationChange | null } | null>(null);
  const [engines, setEngines] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [agency, setAgency] = useAgencyName();
  const [contact, setContact] = useState("");
  const [whiteLabel, setWhiteLabel] = useState(false);
  const [links, setLinks] = useState<{ token: string; views: number; lastViewedAt: string | null }[]>([]);
  const [copied, setCopied] = useState(false);

  const open = useCallback(async (id: number) => {
    const d = await fetch(`/api/reputation?id=${id}`).then((r) => r.json());
    if (d.error) return setErr(d.error);
    setActive({ id, createdAt: d.createdAt, report: d.report, change: d.change });
    setLinks(d.links ?? []);
    setCopied(false);
  }, []);
  const load = useCallback(async () => {
    const d = await fetch("/api/reputation").then((r) => r.json()).catch(() => ({ scans: [] }));
    setScans(d.scans ?? []);
    if (d.scans?.[0]) await open(d.scans[0].id);
    else setActive(null);
  }, [open]);
  useEffect(() => {
    load();
    fetchUsage().then((u) => u?.engines && setEngines(u.engines.filter((e: string) => e !== "meta" && e !== "microsoft").length));
  }, [load, project?.id]);

  async function run() {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/reputation", { method: "POST" });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Tarama yapılamadı");
      window.dispatchEvent(new Event("epicsem:usage-changed"));
      await load();
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    if (!active) return;
    setErr(null);
    const r = await fetch("/api/reputation/share", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ scanId: active.id, days: 30, agency: agency || undefined, contact: contact || undefined, whiteLabel: whiteLabel && !!agency }) });
    const d = await r.json();
    if (!r.ok) return setErr(d.error ?? "Link oluşturulamadı");
    await navigator.clipboard?.writeText(`${location.origin}/paylas/${d.link.token}`).catch(() => {});
    await open(active.id);
    setCopied(true);
  }

  const qs = project ? reputationQuestions(project.name) : [];
  const r = active?.report;

  return (
    <div className="space-y-6">
      <PageHeader
        title="İtibar ve Yorumlar"
        description="AI asistanlarına markanın güvenilir olup olmadığını, şikâyetlerini ve müşteri yorumlarını soruyoruz; ne dediğini ve hangi yorum/şikâyet sitelerine dayandığını gösteriyoruz."
        actions={
          project && (
            <button type="button" onClick={run} disabled={busy || !engines} className={BTN1}>
              {busy ? "Soruluyor… (1 dk)" : `Taramayı başlat · ${qs.length * engines} sorgu`}
            </button>
          )
        }
      />
      {!project && <EmptyBlock title="Önce bir proje seç" description="İtibar taraması aktif projenin markası için yapılır." />}
      {project && <p className="-mt-3 text-xs text-sub">Sorulanlar: {qs.map((q) => `“${q}”`).join(" · ")}. Bu sorular GEO görünürlük ölçümüne karışmaz. Otomatik GEO izlemesi açık markalarda tarama haftada bir kendiliğinden yenilenir.</p>}
      {err && <ErrorBlock message={err} />}

      {project && scans?.length === 0 && !busy && <EmptyBlock title="Henüz itibar taraması yok" description={`${project.name} için ilk taramayı başlat.`} />}

      {r && active && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs text-sub">
            <span>Tarama:</span>
            {scans?.map((s) => (
              <button key={s.id} type="button" onClick={() => open(s.id)} className={`rounded-md px-2 py-0.5 ${s.id === active.id ? "bg-accent/10 font-medium text-accent" : "hover:bg-muted"}`}>
                {fmt(s.createdAt)}
              </button>
            ))}
          </div>

          {active.change && (active.change.sentimentDelta != null || active.change.newReviewSources.length > 0) && (
            <div className={`rounded-2xl px-4 py-3 text-sm ${(active.change.sentimentDelta ?? 0) <= -10 ? "bg-danger/10 text-danger-ink" : "bg-muted text-ink/80"}`} role={(active.change.sentimentDelta ?? 0) <= -10 ? "alert" : undefined}>
              <b>{fmt(active.change.since)} taramasına göre:</b>{" "}
              {active.change.sentimentDelta != null && (active.change.sentimentDelta === 0 ? "ton değişmedi" : `ton ${active.change.sentimentDelta > 0 ? "yükseldi" : "düştü"} (${active.change.from} → ${active.change.to})`)}
              {active.change.newReviewSources.length > 0 && <>{active.change.sentimentDelta != null && " · "}AI ilk kez şu yorum/şikâyet sitelerini gösterdi: {active.change.newReviewSources.join(", ")}</>}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-panel p-3 text-sm">
            <span className="font-medium text-ink">Müşteriye gönder:</span>
            <input value={agency} onChange={(e) => setAgency(e.target.value)} placeholder="Ajans adı" className={`${INPUT} w-40`} maxLength={80} />
            <input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="İletişim (tel/e-posta)" className={`${INPUT} w-48`} maxLength={120} />
            <label className="flex items-center gap-1.5 text-xs text-sub" title="Ajans adı yazılınca kullanılabilir"><input type="checkbox" checked={whiteLabel && !!agency} disabled={!agency} onChange={(e) => setWhiteLabel(e.target.checked)} />Epicsem adını gizle</label>
            <button type="button" onClick={share} className={BTN2}>{copied ? "Link kopyalandı" : "Paylaşım linki oluştur"}</button>
            {links[0] && (
              <a href={`/paylas/${links[0].token}`} target="_blank" rel="noreferrer" className="text-xs text-accent hover:underline">
                Son link · {links[0].views ? `${links[0].views} kez açıldı` : "henüz açılmadı"}
              </a>
            )}
          </div>
          <ReputationReportBody r={r} />
        </>
      )}
    </div>
  );
}
