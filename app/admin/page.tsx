"use client";

import { useEffect, useState } from "react";
import { BTN2, Card, EmptyBlock, ErrorBlock, PageHeader, PageSkeleton } from "@/components/ui";
import { planLabel } from "@/lib/plans";

interface U { id: number; email: string; name: string | null; plan: string; createdAt: string; projects: number; queries: number; ref: string | null }

const PLANS = ["free", "starter", "pro", "agency"] as const;

/** Sahip paneli: müşteriler, paket atama (ödeme alındıktan sonra), şifre sıfırlama bağlantısı. */
export default function AdminPage() {
  const [users, setUsers] = useState<U[] | null>(null);
  const [refEvents, setRefEvents] = useState<{ ref: string; event: string; count: number }[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ id: number; text: string } | null>(null);
  const [q, setQ] = useState("");
  const [cit, setCit] = useState<{ total: number; ready: number; cited: number; pending: number } | null>(null);

  const load = () =>
    fetch("/api/admin/users")
      .then(async (r) => ((r.ok ? r.json() : Promise.reject((await r.json().catch(() => ({}))).error ?? "Yüklenemedi"))))
      .then((d) => { setUsers(d.users); setRefEvents(d.refEvents ?? []); })
      .catch((e) => setErr(String(e)));
  useEffect(() => {
    load();
    fetch("/api/admin/citation-samples").then((r) => (r.ok ? r.json() : null)).then(setCit).catch(() => {});
  }, []);

  async function setPlan(u: U, plan: string) {
    const r = await fetch("/api/admin/users", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: u.id, plan }) });
    setMsg({ id: u.id, text: r.ok ? `Paket: ${planLabel(plan)}` : "Kaydedilemedi" });
    load();
  }
  async function resetLink(u: U) {
    const r = await fetch("/api/admin/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: u.id }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return setMsg({ id: u.id, text: d.error ?? "Bağlantı üretilemedi" });
    await navigator.clipboard.writeText(d.url).catch(() => undefined);
    setMsg({ id: u.id, text: `Kopyalandı, 48 saat geçerli: ${d.url}` });
  }

  async function remove(u: U) {
    if (!window.confirm(`${u.email} hesabı ve bütün verisi kalıcı silinsin mi? Geri alınamaz.`)) return;
    const r = await fetch("/api/admin/users", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: u.id }) });
    if (!r.ok) return setMsg({ id: u.id, text: "Silinemedi" });
    load();
  }

  if (err) return <ErrorBlock message={err} />;
  if (!users) return <PageSkeleton />;
  const list = users.filter((u) => !q.trim() || u.email.includes(q.trim().toLowerCase()));
  return (
    <div className="space-y-6">
      <PageHeader title="Müşteriler (sahip)" description={`${users.length} kayıtlı hesap. Ödeme alınca paketi buradan ata; şifresini unutana tek kullanımlık sıfırlama bağlantısı gönder.`} />
      {cit && (
        <Card>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm">
              <div className="font-medium text-ink">Atıf modeli eğitim verisi</div>
              <p className="mt-1 text-sub">
                {cit.ready.toLocaleString("tr-TR")} hazır örnek ({cit.cited.toLocaleString("tr-TR")} kaynak gösterildi) · {cit.pending.toLocaleString("tr-TR")} sayfa okunmayı bekliyor. Model için birkaç bin hazır örnek gerekir; CSV'yi Colab not defterine (notebooks/atif-modeli.ipynb) yükle.
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-2">
              {cit.ready > 0 && <a href="/api/admin/citation-samples?format=csv" className={BTN2}>Eğitim verisini indir</a>}
              <a href="/api/admin/citation-samples?format=llm" className={BTN2}>Dil modeli verisini indir</a>
            </div>
          </div>
        </Card>
      )}
      <Card>
        {(() => {
          const refs = [...new Set([...users.flatMap((u) => (u.ref ? [u.ref] : [])), ...refEvents.map((e) => e.ref)])];
          if (!refs.length) return null;
          const ym = new Date().toISOString().slice(0, 7);
          const count = (r: string, ev: string) => refEvents.find((e) => e.ref === r && e.event === ev)?.count ?? 0;
          const rows = refs
            .map((r) => ({ r, views: count(r, "view"), used: count(r, "test"), month: users.filter((u) => u.ref === r && u.createdAt.slice(0, 7) === ym).length, total: users.filter((u) => u.ref === r).length }))
            .sort((a, b) => b.month - a.month || b.used - a.used);
          return (
            <div className="mb-4 overflow-x-auto">
              <div className="mb-1.5 text-xs font-medium text-sub">Kaynaklar · bu ay (arac-… = ücretsiz araçtan, diğerleri ?ref= bağlantısından)</div>
              <table className="w-full min-w-[560px] text-xs">
                <thead className="text-left text-sub">
                  <tr>
                    <th className="py-1 font-medium">Kaynak</th>
                    <th className="py-1 text-right font-medium">Görüntülenme</th>
                    <th className="py-1 text-right font-medium">Kullanım</th>
                    <th className="py-1 text-right font-medium">Kayıt</th>
                    <th className="py-1 text-right font-medium">Dönüşüm</th>
                    <th className="py-1 text-right font-medium">Toplam kayıt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border tabular-nums">
                  {rows.map((x) => (
                    <tr key={x.r}>
                      <td className="py-1.5 font-medium">{x.r}</td>
                      <td className="py-1.5 text-right">{x.r.startsWith("arac-") ? x.views : "—"}</td>
                      <td className="py-1.5 text-right">{x.used}</td>
                      <td className="py-1.5 text-right">{x.month}</td>
                      <td className="py-1.5 text-right" title="Bu ayki kayıt / bu ayki kullanım">{x.used ? `%${Math.round((x.month / x.used) * 100)}` : "—"}</td>
                      <td className="py-1.5 text-right">{x.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })()}
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="E-posta ara" aria-label="E-posta ara" className="h-9 w-full max-w-xs rounded-[10px] border border-border bg-panel px-3 text-sm outline-none focus:border-[#BDB4FF]" />
        {!list.length ? (
          <EmptyBlock title="Kayıtlı hesap yok" />
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="text-left text-xs text-sub">
                <tr>
                  <th className="py-1.5 font-medium">Hesap</th>
                  <th className="font-medium">Kayıt</th>
                  <th className="font-medium">Proje</th>
                  <th className="font-medium">AI sorgusu (bu ay)</th>
                  <th className="font-medium">Paket</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {list.map((u) => (
                  <tr key={u.id} className="border-t border-border align-top">
                    <td className="py-2 pr-3">
                      <div className="font-medium text-ink">{u.email}</div>
                      {u.name && <div className="text-xs text-sub">{u.name}</div>}
                      {msg?.id === u.id && <div className="mt-1 break-all text-xs text-accent">{msg.text}</div>}
                    </td>
                    <td className="pr-3 text-xs text-sub">
                      {new Date(u.createdAt).toLocaleDateString("tr-TR")}
                      {u.ref && <div title="Kayıttan önce geldiği bağlantı">kaynak: {u.ref}</div>}
                    </td>
                    <td className="pr-3 tabular-nums">{u.projects}</td>
                    <td className="pr-3 tabular-nums">{u.queries}</td>
                    <td className="pr-3">
                      <select value={u.plan} onChange={(e) => setPlan(u, e.target.value)} aria-label={`${u.email} paketi`} className="h-8 rounded-[8px] border border-border bg-panel px-2 text-xs">
                        {PLANS.map((p) => (
                          <option key={p} value={p}>
                            {p === "free" ? "Deneme / ücretsiz" : planLabel(p)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="text-right">
                      <button type="button" onClick={() => resetLink(u)} className={`${BTN2} h-8 text-xs`}>
                        Şifre sıfırlama linki
                      </button>
                      <button type="button" onClick={() => remove(u)} className="ml-2 text-xs text-danger-ink hover:underline">
                        Sil
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
