"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BTN2, Card, CardHeader, EmptyBlock, ErrorBlock, PageHeader, PageSkeleton } from "@/components/ui";
import { useProject } from "@/components/ProjectProvider";
import type { DomainStats } from "@/lib/competitor-compare";

interface Resp {
  error?: string;
  project: { name: string; domain: string; competitors: number } | null;
  checkedAt?: string | null;
  keywords?: number;
  domains?: DomainStats[];
  matrix?: { keyword: string; ai: boolean; positions: (number | null)[] }[];
  behind?: { keyword: string; me: number | null; rival: string; rivalPosition: number }[];
  discovered?: { domain: string; keywords: number; best: number }[];
}

const pos = (p: number | null) => (p == null ? "—" : String(p));
const cell = (p: number | null) => (p == null ? "text-sub" : p <= 3 ? "font-semibold text-seo-ink" : "text-ink");

/** Rakip kıyaslama: takip edilen kelimelerde sen ve rakiplerin; veriyi sıra takibinin kaydettiği Google ilk 10'undan alır. */
export default function CompetitorComparePage() {
  const { project, update } = useProject();
  const [d, setD] = useState<Resp | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [serpAvailable, setSerpAvailable] = useState(true);

  useEffect(() => {
    fetch("/api/keywords/research").then((r) => (r.ok ? r.json() : {})).then((x: { serpAvailable?: boolean }) => setSerpAvailable(!!x.serpAvailable)).catch(() => {});
  }, []);

  useEffect(() => {
    setD(null);
    fetch("/api/rankings/compare")
      .then((r) => r.json())
      .then(setD)
      .catch(() => setD({ error: "Veri alınamadı", project: null }));
  }, [project?.id, tick]);

  async function addRival(domain: string) {
    if (!project) return;
    setAdding(domain);
    try {
      await update({ id: project.id, competitors: [...project.competitors, { name: domain, domain }] });
      setTick((t) => t + 1);
    } finally {
      setAdding(null);
    }
  }

  const header = <PageHeader title="Rakiplerinle Google'da kim önde?" description="Takip ettiğin kelimelerde sen ve rakiplerin: kaç kelimede ilk 3 ve ilk 10'dasınız, ortalama sıra ve tahmini tıklama payı. Ek arama harcamaz; sıra takibinin son kontrolündeki Google ilk 10'unu kullanır." />;
  if (!d) return <PageSkeleton />;
  if (d.error) return <div className="space-y-6">{header}<ErrorBlock message={d.error} /></div>;
  if (!d.project)
    return (
      <div className="space-y-6">
        {header}
        <Card><EmptyBlock title="Önce bir proje seç" description="Sol alttaki proje seçiciden siteni seç ya da Proje Ayarları'ndan ekle." /></Card>
      </div>
    );
  if (!d.keywords)
    return (
      <div className="space-y-6">
        {header}
        <Card>
          {serpAvailable ? (
            <EmptyBlock
              title={`${d.project.domain} için henüz sıra verisi yok`}
              description="Kıyaslama, Sıra Takibi'ndeki kelimelerin günlük Google kontrolünden hesaplanır. Kelime ekle; ilk kontrolden sonra burada görünür."
              action={<Link href="/rankings" className={BTN2}>Sıra Takibi'ne git</Link>}
            />
          ) : (
            <EmptyBlock
              title="Google sıraları için SerpApi bağlantısı gerekli"
              description={`${d.project.domain} ve rakiplerinin Google sıraları SerpApi ile okunur. Anahtarı Bağlantılar'dan ekle, sonra Sıra Takibi'ne kelime ekle; ilk kontrolden sonra kıyaslama burada görünür.`}
              action={<Link href="/integrations" className={BTN2}>SerpApi'yi bağla</Link>}
            />
          )}
        </Card>
      </div>
    );

  const doms = d.domains ?? [];
  return (
    <div className="space-y-6">
      {header}
      <p className="text-xs text-sub">
        {d.project.domain} · {d.keywords} kelime{d.checkedAt ? ` · son kontrol ${new Date(d.checkedAt).toLocaleDateString("tr-TR")}` : ""}
      </p>
      {doms.length < 2 && (
        <Card>
          <EmptyBlock title="Rakip eklenmemiş" description="Proje Ayarları'ndan rakiplerini ekle ya da aşağıda, kelimelerinde sık çıkan sitelerden birini tek tıkla rakip yap." />
          <div className="mt-3 flex justify-center"><Link href="/project" className={BTN2}>Proje Ayarları</Link></div>
        </Card>
      )}
      <Card>
        <CardHeader title="Görünürlük karşılaştırması" subtitle="Tıklama payı, sıraya göre ortalama tıklama oranıyla hesaplanan tahmindir; gerçek trafik değildir." />
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[32rem] text-sm">
            <thead className="text-left text-xs text-sub">
              <tr><th className="py-1.5 font-medium">Site</th><th className="text-right font-medium">İlk 3</th><th className="text-right font-medium">İlk 10</th><th className="text-right font-medium">Ort. sıra</th><th className="w-40 pl-4 font-medium">Tahmini tıklama payı</th></tr>
            </thead>
            <tbody>
              {doms.map((x) => (
                <tr key={x.domain} className={`border-t border-border ${x.own ? "bg-accent/5" : ""}`}>
                  <td className="py-2"><div className="font-medium text-ink">{x.name}{x.own ? " (sen)" : ""}</div><div className="text-xs text-sub">{x.domain}</div></td>
                  <td className="text-right tabular-nums">{x.top3}</td>
                  <td className="text-right tabular-nums">{x.top10}/{d.keywords}</td>
                  <td className="text-right tabular-nums">{x.avgPosition != null ? x.avgPosition.toFixed(1).replace(".", ",") : "—"}</td>
                  <td className="pl-4">
                    <div className="flex items-center gap-2">
                      <div className="h-2 flex-1 rounded-full bg-muted"><div className={`h-2 rounded-full ${x.own ? "bg-accent" : "bg-ink/40"}`} style={{ width: `${Math.min(100, x.share * 100)}%` }} /></div>
                      <span className="w-12 text-right text-xs tabular-nums">%{(x.share * 100).toFixed(1)}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      {!!d.behind?.length && (
        <Card>
          <CardHeader title="Rakibin önde olduğu kelimeler" subtitle="Önce bunlara bak: rakibin sayfasını SERP Analizi'nde incele, kendi sayfanı güçlendir." />
          <ul className="mt-2 divide-y divide-border text-sm">
            {d.behind.map((b) => (
              <li key={b.keyword} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                <span className="min-w-0 flex-1 font-medium text-ink">{b.keyword}</span>
                <span className="text-xs text-sub">{b.rival}: {b.rivalPosition}. · sen: {b.me ? `${b.me}.` : "ilk 10'da yok"}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {doms.length > 0 && (
        <Card>
          <CardHeader title="Kelime kelime sıralar" subtitle="Son kontroldeki Google sırası; — ilk 10'da yok demek." />
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[28rem] text-sm">
              <thead className="text-left text-xs text-sub">
                <tr><th className="py-1.5 font-medium">Kelime</th>{doms.map((x) => <th key={x.domain} className="max-w-[7rem] truncate text-right font-medium" title={x.domain}>{x.own ? "Sen" : x.name}</th>)}</tr>
              </thead>
              <tbody>
                {(d.matrix ?? []).map((m) => (
                  <tr key={m.keyword} className="border-t border-border">
                    <td className="max-w-[16rem] truncate py-2">{m.keyword}{m.ai && <span className="ml-1.5 text-[11px] text-sub">AI Overview</span>}</td>
                    {m.positions.map((p, i) => <td key={i} className={`text-right tabular-nums ${cell(p)}`}>{pos(p)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      {!!d.discovered?.length && (
        <Card>
          <CardHeader title="Kelimelerinde sık çıkan diğer siteler" subtitle="Rakip listende yok ama aynı aramalarda karşına çıkıyor. Gerçek arama rakibinse ekle." />
          <ul className="mt-2 divide-y divide-border text-sm">
            {d.discovered.map((x) => (
              <li key={x.domain} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1 truncate font-medium text-ink">{x.domain}</span>
                <span className="text-xs text-sub">{x.keywords} kelimede · en iyi {x.best}.</span>
                {project && (
                  <button type="button" className={BTN2} disabled={!!adding} onClick={() => addRival(x.domain)}>
                    {adding === x.domain ? "Ekleniyor…" : "Rakip ekle"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
