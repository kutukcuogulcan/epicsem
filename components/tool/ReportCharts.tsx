"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardHeader } from "@/components/ui";
import KpiCard from "@/components/tool/KpiCard";
import { DOMAIN_TYPE_LABEL } from "@/components/OverviewPanel";
import type { ReportExtras } from "@/lib/report-extras";
import type { GeoReport } from "@/lib/geo-report";
import { EngineDot } from "@/components/tool/MonitorBits";
import { ENGINE_META } from "@/lib/engine-meta";

const day = (iso: string) => new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
const pct = (x: number) => `%${Math.round(x * 100)}`;
/** Test etiketi: gün; aynı gün başka test varsa saat de (eksende aynı etiket iki kez çıkmasın). */
export const testLabel = (ats: string[], i: number) => (ats.some((a, j) => j !== i && day(a) === day(ats[i])) ? `${day(ats[i])} ${new Date(ats[i]).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}` : day(ats[i]));

/** Tek seri: testten teste görünürlük. Renk --accent (paylaşılan raporda ajans rengi). */
export function TrendChart({ trend }: { trend: ReportExtras["trend"] }) {
  if (trend.length < 2) return null;
  const data = trend.map((t, i) => ({ at: testLabel(trend.map((u) => u.at), i), v: Math.round(t.visibility * 100), sov: Math.round(t.shareOfVoice * 100) }));
  const first = data[0].v, last = data[data.length - 1].v;
  return (
    <Card>
      <CardHeader title="Görünürlük trendi" subtitle={`Son ${data.length} test: %${first} → %${last} (${last - first >= 0 ? "+" : ""}${last - first} puan). Aynı ülkede yapılan testler.`} />
      <div className="mt-3 h-48 text-accent" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
            <CartesianGrid stroke="#e9eaeb" vertical={false} />
            <XAxis dataKey="at" tick={{ fontSize: 11, fill: "#535862" }} tickLine={false} axisLine={false} />
            <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tickFormatter={(v) => `%${v}`} tick={{ fontSize: 11, fill: "#535862" }} tickLine={false} axisLine={false} />
            <Tooltip formatter={(v) => [`%${v}`, "Görünürlük"]} contentStyle={{ borderRadius: 10, border: "1px solid #e9eaeb", fontSize: 12 }} cursor={{ stroke: "#e9eaeb" }} />
            <Line type="monotone" dataKey="v" stroke="currentColor" strokeWidth={2} dot={{ r: 4, fill: "currentColor", stroke: "#fff", strokeWidth: 2 }} activeDot={{ r: 5 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Testlere göre görünürlük ve pay</caption>
        <thead><tr><th>Test</th><th>Görünürlük</th><th>Pay</th></tr></thead>
        <tbody>{data.map((d, i) => <tr key={i}><td>{d.at}</td><td>%{d.v}</td><td>%{d.sov}</td></tr>)}</tbody>
      </table>
    </Card>
  );
}

/** AI'ın kaynak gösterdiği sitelerin türü (atıf payı); tek renk, büyüklük çubukla. */
export function SourceMix({ mix }: { mix: ReportExtras["sourceMix"] }) {
  if (!mix.length) return null;
  const max = Math.max(...mix.map((m) => m.share));
  const you = mix.find((m) => m.type === "You");
  return (
    <Card>
      <CardHeader title="Kaynak türleri" subtitle={`AI cevaplarında kaynak gösterilen sitelerin türü (son test, ${mix.reduce((a, m) => a + m.count, 0)} atıf). ${you ? `Kendi siten atıfların ${pct(you.share)}'i.` : "Kendi siten hiç kaynak gösterilmedi."}`} />
      <ul className="mt-3 space-y-2">
        {mix.map((m) => (
          <li key={m.type} className="grid grid-cols-[7.5rem_1fr_3.5rem] items-center gap-3 text-sm">
            <span className={m.type === "You" ? "font-semibold text-ink" : "text-ink"}>{DOMAIN_TYPE_LABEL[m.type]}</span>
            <span className="h-2 rounded-full bg-muted">
              <span className={`block h-2 rounded-full ${m.type === "You" ? "bg-accent" : "bg-accent/50"}`} style={{ width: `${Math.max(2, (m.share / max) * 100)}%` }} />
            </span>
            <span className="text-right tabular-nums text-sub">{pct(m.share)}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Görünürlük + pay (SoV), ortalama sıra, duygu kartları; değişim önceki teste göre (test özetlerinden, puan). */
/** Sıra: küçük daha iyi; çizgi iyileşince yükselsin diye en kötü değerden çıkarılır (dolgu alta kalsın, değerler ≥0). */
const flip = (xs?: number[]) => xs && xs.map((v) => Math.max(...xs) - v);

export function KpiCards({ visibility, margin, extras: x }: { visibility?: number; margin?: number; extras?: ReportExtras }) {
  const k = x?.kpi, pk = x?.prevKpi;
  const n = [visibility != null, !!k, k?.avgPosition != null, k?.avgSentiment != null].filter(Boolean).length;
  return (
    <div className={`grid grid-cols-2 gap-3 ${n === 3 ? "lg:grid-cols-3 print:grid-cols-3" : "lg:grid-cols-4 print:grid-cols-4"}`}>
      {visibility != null && <KpiCard label="Görünürlük" value={pct(visibility)} hint={margin ? `±${margin} puan` : undefined} delta={k && pk ? Math.round((k.visibility - pk.visibility) * 100) : null} spark={x?.trend.map((t) => t.visibility * 100)} />}
      {k && <KpiCard label="Pay (SoV)" value={pct(k.shareOfVoice)} delta={pk ? Math.round((k.shareOfVoice - pk.shareOfVoice) * 100) : null} spark={x?.trend.map((t) => t.shareOfVoice * 100)} />}
      {k?.avgPosition != null && <KpiCard label="Ortalama sıra" value={k.avgPosition.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} deltaGoodWhen="down" delta={pk?.avgPosition != null ? Math.round((k.avgPosition - pk.avgPosition) * 10) / 10 : null} spark={flip(x?.trend.flatMap((t) => (t.avgPosition != null ? [t.avgPosition] : [])))} />}
      {k?.avgSentiment != null && <KpiCard label="Duygu" value={`${k.avgSentiment}/100`} hint="50 nötr" delta={pk?.avgSentiment != null ? k.avgSentiment - pk.avgSentiment : null} spark={x?.trend.flatMap((t) => (t.avgSentiment != null ? [t.avgSentiment] : []))} />}
    </div>
  );
}

/** Rakiplerle pay: son testlerde her markanın cevaplardaki payı; sen kalın, son sütun ilk testten bu yana değişim. */
export function SovTable({ sov }: { sov: ReportExtras["sov"] }) {
  if (!sov) return null;
  const change = (v: (number | null)[]) => {
    const xs = v.filter((x): x is number => x != null);
    if (xs.length < 2) return "—";
    const d = Math.round((xs[xs.length - 1] - xs[0]) * 100);
    return `${d > 0 ? "+" : ""}${d}`;
  };
  return (
    <Card>
      <CardHeader title="Rakiplerle pay" subtitle="Markaların AI cevaplarındaki payı (share of voice), son testler. Değişim: ilk ölçümden son teste, puan. —: o testte ölçülmedi." />
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-sub">
            <tr><th className="py-1.5 font-medium">Marka</th>{sov.at.map((a, i) => <th key={a} className="pr-3 font-medium tabular-nums">{testLabel(sov.at, i)}</th>)}{sov.at.length > 1 && <th className="font-medium">Değişim</th>}</tr>
          </thead>
          <tbody>
            {sov.rows.map((r) => (
              <tr key={r.brand} className={`border-t border-border ${r.own ? "font-semibold text-ink" : ""}`}>
                <td className="py-2 pr-2 text-ink">{r.brand}{r.own && <span className="ml-1 text-xs font-normal text-sub">(sen)</span>}</td>
                {r.values.map((v, i) => <td key={i} className="pr-3 tabular-nums">{v == null ? "—" : pct(v)}</td>)}
                {sov.at.length > 1 && <td className="tabular-nums text-sub">{change(r.values)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

/** AI motorlarına göre görünürlük ve ilk sıra (son test); tek motorda gösterilmez. */
export function EngineTable({ byEngine, missing = [] }: { byEngine?: GeoReport["byEngine"]; missing?: string[] }) {
  if (!byEngine || byEngine.length + missing.length < 2) return null;
  return (
    <Card>
      <CardHeader title="AI motorlarına göre" subtitle="Son test; en zayıf motor önce. Aynı sorular her motora soruldu." />
      <table className="mt-3 w-full text-sm">
        <thead className="text-left text-xs text-sub">
          <tr><th className="py-1.5 font-medium">Motor</th><th className="font-medium">Cevap</th><th className="font-medium">Görünürlük</th><th className="font-medium">İlk sırada</th></tr>
        </thead>
        <tbody>
          {byEngine.map((e) => (
            <tr key={e.engine} className="border-t border-border">
              <td className="py-2 text-ink"><span className="inline-flex items-center gap-2"><EngineDot engine={e.engine} size={16} />{ENGINE_META[e.engine]?.name ?? e.engine}</span></td>
              <td className="tabular-nums text-sub">{e.answers}</td>
              <td className="tabular-nums">{pct(e.visibility)}</td>
              <td className="tabular-nums">{pct(e.winRate)}</td>
            </tr>
          ))}
          {/* Cevap vermeyen motor 0 gibi görünmesin: sonuçlara katılmadığı açıkça yazılır. */}
          {missing.map((e) => (
            <tr key={e} className="border-t border-border text-sub">
              <td className="py-2"><span className="inline-flex items-center gap-2"><EngineDot engine={e} size={16} />{ENGINE_META[e]?.name ?? e}</span></td>
              <td colSpan={3} className="text-xs">Bu testte ölçülemedi (motor cevap vermedi); sonuçlara katılmadı.</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

/** Gerçek cevaplardan alıntılar (son test). */
export function Quotes({ quotes }: { quotes?: GeoReport["quotes"] }) {
  if (!quotes?.length) return null;
  return (
    <Card>
      <CardHeader title="AI ne dedi?" subtitle="Son testteki gerçek cevaplardan, markanın geçtiği ilk cümle. AI cevapları testten teste değişir; örnek olarak okuyun." />
      <ul className="mt-3 space-y-3">
        {quotes.map((q) => (
          <li key={q.question + q.engine} className="border-l-2 border-border pl-3">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-sub">
              <EngineDot engine={q.engine} size={14} />
              <span>{ENGINE_META[q.engine]?.name ?? q.engine}</span>
              <span className={q.won ? "text-seo-ink" : "text-danger-ink"}>{q.won ? "İlk sıradasın" : `${q.brand} önde, sen yoksun`}</span>
            </p>
            <p className="mt-1 text-sm font-medium text-ink">{q.question}</p>
            <blockquote className="mt-1 text-sm text-sub">“{q.text}”</blockquote>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Son testte en çok kaynak gösterilen siteler; kendi siten kalın. Atıf: cevaplardaki kaynak sayısı; Cevap: kaç cevapta geçtiği. */
export function TopSources({ rows }: { rows?: ReportExtras["topSources"] }) {
  if (!rows?.length) return null;
  return (
    <Card>
      <CardHeader title="En çok kaynak gösterilen siteler" subtitle="Son testte AI cevaplarının dayandığı siteler. Atıf: toplam kaynak gösterimi; Cevap: kaç cevapta geçtiği; Pay: tüm atıflar içinde." />
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-sub">
            <tr><th className="py-1.5 font-medium">Site</th><th className="pr-3 font-medium">Tür</th><th className="pr-3 font-medium">Atıf</th><th className="pr-3 font-medium">Cevap</th><th className="font-medium">Pay</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.domain} className={`border-t border-border ${r.type === "You" ? "font-semibold" : ""}`}>
                <td className="max-w-[12rem] truncate py-2 pr-3 text-ink">{r.domain}</td>
                <td className="pr-3 text-sub">{DOMAIN_TYPE_LABEL[r.type]}</td>
                <td className="pr-3 tabular-nums">{r.count}</td>
                <td className="pr-3 tabular-nums text-sub">{r.chats ?? "—"}</td>
                <td className="tabular-nums">{pct(r.share)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
