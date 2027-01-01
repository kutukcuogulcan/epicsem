"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BTN2, Card, CardHeader, EmptyBlock, ErrorBlock, PageHeader, PageSkeleton, StatCard } from "@/components/ui";
import { useProject } from "@/components/ProjectProvider";
import { sensorLevel } from "@/lib/serp-sensor";

interface Resp {
  error?: string;
  project: { name: string; domain: string } | null;
  days?: { date: string; score: number; keywords: number }[];
  today?: number | null;
  avg?: number | null;
  aiShare?: number | null;
  keywords?: { keyword: string; score: number; at: string; entered: string[]; left: string[] }[];
  tracked?: number;
}

const one = (n: number) => n.toFixed(1).replace(".", ",");
const tone = (s: number) => (s < 2 ? "bg-emerald-500/70" : s < 5 ? "bg-amber-500/80" : "bg-red-500/80");
const dayLabel = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("tr-TR", { day: "numeric", month: "short" });

/** SERP Sensörü: takip edilen kelimelerde Google ilk 10'u ne kadar oynuyor. Sıra takibinin kayıtlarından, ek arama yok. */
export default function SerpSensorPage() {
  const { project } = useProject();
  const [d, setD] = useState<Resp | null>(null);

  useEffect(() => {
    setD(null);
    fetch("/api/rankings/sensor").then((r) => r.json()).then(setD).catch(() => setD({ error: "Veri alınamadı", project: null }));
  }, [project?.id]);

  const header = <PageHeader title="Google sonuçları ne kadar oynuyor?" description="Takip ettiğin kelimelerde ilk 10'un günden güne değişimi, 0 (aynı) ile 10 (tamamen yenilendi) arası. Herkes birden düştüyse sebep büyük ihtimalle Google güncellemesi, senin sayfan değil. Ek arama harcamaz." />;
  if (!d) return <PageSkeleton />;
  if (d.error) return <div className="space-y-6">{header}<ErrorBlock message={d.error} /></div>;
  if (!d.project) return <div className="space-y-6">{header}<Card><EmptyBlock title="Önce bir proje seç" description="Sol alttaki proje seçiciden siteni seç ya da Proje Ayarları'ndan ekle." /></Card></div>;
  if (!d.days?.length)
    return (
      <div className="space-y-6">
        {header}
        <Card>
          <EmptyBlock
            title={d.tracked ? "Karşılaştırmak için en az iki kontrol gerekli" : `${d.project.domain} için henüz sıra verisi yok`}
            description="Sensör, Sıra Takibi'nin her gün kaydettiği Google ilk 10'unu bir önceki günle karşılaştırır. Kelime ekle; ikinci günlük kontrolden sonra burada görünür."
            action={<Link href="/rankings" className={BTN2}>Sıra Takibi'ne git</Link>}
          />
        </Card>
      </div>
    );

  const max = Math.max(10, ...d.days.map((x) => x.score));
  return (
    <div className="space-y-6">
      {header}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Son gün" value={d.today != null ? one(d.today) : "—"} hint={d.today != null ? sensorLevel(d.today) : undefined} />
        <StatCard label="30 gün ortalaması" value={d.avg != null ? one(d.avg) : "—"} hint={`${d.tracked} kelime`} />
        <StatCard label="AI Overview çıkan kelime" value={d.aiShare != null ? `%${d.aiShare}` : "—"} hint="son kontrolde" />
      </div>
      <Card>
        <CardHeader title="Günlük dalgalanma" subtitle="Yeşil sakin (0-2), sarı hareketli (2-5), kırmızı çok hareketli (5+). Çubuğun üstüne gelince gün ve kelime sayısı görünür." />
        <div className="mt-3 flex h-36 items-end gap-1 overflow-x-auto">
          {d.days.map((x) => (
            <div key={x.date} className="flex min-w-[14px] flex-1 flex-col items-center gap-1" title={`${dayLabel(x.date)}: ${one(x.score)} (${x.keywords} kelime)`}>
              <div className={`w-full rounded-t ${tone(x.score)}`} style={{ height: `${Math.max(2, (x.score / max) * 110)}px` }} />
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[11px] text-sub"><span>{dayLabel(d.days[0].date)}</span><span>{dayLabel(d.days[d.days.length - 1].date)}</span></div>
      </Card>
      {!!d.keywords?.length && (
        <Card>
          <CardHeader title="Kelime bazında son değişim" subtitle="Son iki kontrol arası. En çok oynayan üstte; ilk 10'a giren ve çıkan siteler yanında." />
          <ul className="mt-2 divide-y divide-border text-sm">
            {d.keywords.map((k) => (
              <li key={k.keyword} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                <span className="min-w-0 flex-1 font-medium text-ink">{k.keyword}</span>
                {!!k.entered.length && <span className="text-xs text-emerald-700">Girdi: {k.entered.slice(0, 3).join(", ")}</span>}
                {!!k.left.length && <span className="text-xs text-red-700">Çıktı: {k.left.slice(0, 3).join(", ")}</span>}
                <span className="w-24 text-right text-xs tabular-nums text-sub">{one(k.score)} · {sensorLevel(k.score)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
