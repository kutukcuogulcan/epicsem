"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BTN1, BTN2, Card, CardHeader, EmptyBlock, ErrorBlock, INPUT, PageHeader, PageSkeleton, StatCard } from "@/components/ui";
import { summarizeGrid, topRivals, type GridCell, type LocalResult } from "@/lib/map-grid";
import type { MapPlace, MapScan } from "@/lib/db";
import { useProject } from "@/components/ProjectProvider";

interface Info { available: boolean; ownKey: boolean; maxSize: number; perDay: number; usedToday: number; month: { used: number; limit: number } | null; scans: MapScan[] }

const tone = (r: number | null) => (r == null ? "bg-danger/15 text-danger-ink" : r <= 3 ? "bg-seo/20 text-seo-ink" : r <= 10 ? "bg-warn/20 text-warn-ink" : "bg-danger/10 text-danger-ink");

function Grid({ scan }: { scan: MapScan }) {
  const byPos = new Map(scan.cells.map((c) => [`${c.row}:${c.col}`, c]));
  const s = summarizeGrid(scan.cells);
  const rivals = topRivals(scan.cells, scan.place.name);
  const mid = (scan.size - 1) / 2;
  return (
    <Card>
      <CardHeader title={`"${scan.keyword}" · ${scan.place.name}`} subtitle={`${scan.size}×${scan.size} ızgara · ${scan.radiusKm} km yarıçap · ${new Date(scan.createdAt).toLocaleString("tr-TR")}`} />
      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,22rem)_1fr]">
        <div>
          <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${scan.size}, minmax(0, 1fr))` }} role="img" aria-label="Bölgelere göre Google Haritalar sırası">
            {Array.from({ length: scan.size * scan.size }, (_, i) => {
              const row = Math.floor(i / scan.size);
              const col = i % scan.size;
              const c = byPos.get(`${row}:${col}`) as GridCell | undefined;
              const center = row === mid && col === mid;
              return (
                <div key={i} title={c ? `${c.lat}, ${c.lng}\nİlk 3: ${c.top.map((t) => t.title).join(", ")}` : "Ölçülemedi"} className={`flex aspect-square items-center justify-center rounded-full text-sm font-semibold tabular-nums ${c ? tone(c.rank) : "bg-muted text-sub"} ${center ? "ring-2 ring-accent ring-offset-2" : ""}`}>
                  {c ? (c.rank ?? "20+") : "?"}
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-sub">Kuzey yukarıda; ortadaki halka işletmenin konumu. Her nokta, o konumdan yapılan Google Haritalar aramasındaki sıran. 20+ = ilk 20'de yok.</p>
        </div>
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            <StatCard label="İlk 3'te" value={`${s.top3}/${s.points}`} />
            <StatCard label="Görünen" value={`${s.found}/${s.points}`} hint="İlk 20'de" />
            <StatCard label="Ort. sıra" value={s.avgRank != null ? String(s.avgRank).replace(".", ",") : "—"} />
          </div>
          {rivals.length > 0 && (
            <div>
              <div className="mb-1 text-xs font-medium text-sub">Bu bölgede en çok ilk 3'e giren işletmeler</div>
              <ul className="divide-y divide-border text-sm">
                {rivals.map((r) => <li key={r.title} className="flex justify-between gap-3 py-1.5"><span className="truncate">{r.title}</span><span className="shrink-0 text-xs text-sub">{r.top3} noktada ilk 3</span></li>)}
              </ul>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}

/** Harita sıra takibi: işletmenin Google Haritalar sırası, çevresindeki ızgara noktalarından bölge bölge. */
export default function MapRankPage() {
  const { project } = useProject();
  const [info, setInfo] = useState<Info | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<LocalResult[] | null>(null);
  const [place, setPlace] = useState<MapPlace | null>(null);
  const [keyword, setKeyword] = useState("");
  const [size, setSize] = useState(3);
  const [radius, setRadius] = useState(2);
  const [weekly, setWeekly] = useState(true);
  const [busy, setBusy] = useState<"find" | "scan" | null>(null);
  const [view, setView] = useState<MapScan | null>(null);

  const load = () =>
    fetch("/api/map-rank")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) return setErr(d.error);
        setInfo(d);
        window.dispatchEvent(new Event("epicsem:usage-changed")); // sayfa açılınca "sıran düştü" uyarısı görüldü sayılır
      })
      .catch(() => setErr("Veri alınamadı"));
  useEffect(() => {
    load();
  }, []);

  async function post(body: object) {
    const r = await fetch("/api/map-rank", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error ?? "İşlem başarısız");
    return d;
  }

  async function find() {
    setBusy("find");
    setErr(null);
    try {
      setFound((await post({ action: "find", query: q })).results);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Arama başarısız");
    } finally {
      setBusy(null);
    }
  }

  async function scan() {
    if (!place) return;
    setBusy("scan");
    setErr(null);
    try {
      const d = await post({ action: "scan", place, keyword, size, radiusKm: radius, weekly });
      setView(d);
      load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Tarama başarısız");
    } finally {
      setBusy(null);
    }
  }

  if (!info && !err) return <PageSkeleton />;
  const header = <PageHeader title="Google Haritalar'da hangi bölgede kaçıncısın?" description="İşletmenin çevresinde ızgara noktalarından Google Haritalar araması yapar; her bölgede kaçıncı çıktığını ve orada kimin önde olduğunu gösterir." />;
  if (info && !info.available)
    return (
      <div className="space-y-6">
        {header}
        <Card>
          <EmptyBlock title="SerpApi bağlantısı gerekli" description="Harita sıraları Google Haritalar sonuçlarından okunur (her nokta 1 arama)." />
          <div className="mt-3 flex justify-center"><Link href="/integrations" className={BTN2}>Bağlantılar</Link></div>
        </Card>
      </div>
    );

  const sizes = [3, 5, 7].filter((x) => !info || x <= info.maxSize);
  const cost = size * size;
  return (
    <div className="space-y-6">
      {header}
      {err && <ErrorBlock message={err} />}
      <Card>
        <CardHeader title="1. İşletmeni bul" subtitle="Google Haritalar'daki adını ve semtini yaz." />
        <form className="mt-3 flex flex-col gap-2 sm:flex-row" onSubmit={(e) => (e.preventDefault(), find())}>
          <label htmlFor="map-q" className="sr-only">İşletme adı</label>
          <input id="map-q" className={INPUT} value={q} onChange={(e) => setQ(e.target.value)} placeholder="ör. Çınar Kahve Kadıköy" maxLength={150} />
          <button type="submit" className={`${BTN2} h-9 justify-center sm:w-32`} disabled={busy !== null || q.trim().length < 2}>{busy === "find" ? "Aranıyor…" : "Bul"}</button>
        </form>
        {found && (
          found.length ? (
            <ul className="mt-3 divide-y divide-border text-sm">
              {found.map((r) => {
                const on = place?.placeId === r.placeId && place?.name === r.title;
                return (
                  <li key={`${r.placeId}-${r.title}`}>
                    <button type="button" aria-pressed={on} onClick={() => setPlace({ name: r.title, placeId: r.placeId, lat: r.lat!, lng: r.lng!, address: r.address })} className={`flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left ${on ? "bg-accent/5 shadow-[inset_0_0_0_1px_#BDB4FF]" : "hover:bg-muted"}`}>
                      <span className="min-w-0 flex-1"><span className="block truncate font-medium text-ink">{r.title}</span><span className="block truncate text-xs text-sub">{r.address ?? ""}</span></span>
                      {r.rating != null && <span className="shrink-0 text-xs text-sub">★ {r.rating}{r.reviews != null ? ` (${r.reviews})` : ""}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-sub">İşletme bulunamadı; adını Google Haritalar'daki gibi, semtiyle yaz.</p>
          )
        )}
      </Card>
      {place && (
        <Card>
          <CardHeader title="2. Kelime ve bölge" subtitle={`${place.name}${place.address ? ` · ${place.address}` : ""}`} />
          <div className="mt-3 space-y-3">
            <div>
              <label htmlFor="map-kw" className="text-xs font-medium text-sub">Müşterilerin aradığı kelime</label>
              <input id="map-kw" className={`${INPUT} mt-1`} value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="ör. kahve dükkanı" maxLength={120} />
            </div>
            <div className="flex flex-wrap gap-4">
              <div>
                <div className="text-xs font-medium text-sub">Izgara</div>
                <div className="mt-1 flex gap-1.5" role="radiogroup" aria-label="Izgara boyutu">
                  {sizes.map((x) => <button key={x} type="button" role="radio" aria-checked={size === x} onClick={() => setSize(x)} className={`h-8 rounded-[9px] px-3 text-[13px] font-medium ${size === x ? "bg-accent/5 text-ink shadow-[inset_0_0_0_1px_#BDB4FF]" : "text-sub shadow-[inset_0_0_0_1px_#E4E5E8]"}`}>{x}×{x}</button>)}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-sub">Yarıçap</div>
                <div className="mt-1 flex gap-1.5" role="radiogroup" aria-label="Yarıçap">
                  {[1, 2, 5, 10].map((x) => <button key={x} type="button" role="radio" aria-checked={radius === x} onClick={() => setRadius(x)} className={`h-8 rounded-[9px] px-3 text-[13px] font-medium ${radius === x ? "bg-accent/5 text-ink shadow-[inset_0_0_0_1px_#BDB4FF]" : "text-sub shadow-[inset_0_0_0_1px_#E4E5E8]"}`}>{x} km</button>)}
                </div>
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm text-ink/80">
              <input type="checkbox" checked={weekly} onChange={(e) => setWeekly(e.target.checked)} className="h-4 w-4 accent-[#4f00ff]" />
              Her hafta aynı ayarla otomatik tekrar tara ({cost} arama/hafta)
            </label>
            <button type="button" className={`${BTN1} h-9`} disabled={busy !== null || keyword.trim().length < 2} onClick={scan}>
              {busy === "scan" ? `${cost} nokta taranıyor (1–2 dk)…` : `Tara (${cost} arama)`}
            </button>
            <p className="text-xs text-sub">{project ? `Tarama "${project.name}" projesine bağlanır ve o projenin aylık raporunda görünür.` : "Proje seçili değil: tarama hiçbir müşterinin aylık raporuna girmez."}</p>
            {info?.month && info.month.limit < 1e8 ? (
              <p className="text-xs text-sub">Bu ay kullanılan: {info.month.used}/{info.month.limit} arama (3×3 tarama 9 arama). Daha büyük ızgara ve sınır için kendi SerpApi anahtarını bağlayabilirsin.</p>
            ) : (
              info && info.perDay < 1e8 && <p className="text-xs text-sub">Bugün kullanılan: {info.usedToday}/{info.perDay} arama.</p>
            )}
          </div>
        </Card>
      )}
      {view && <Grid scan={view} />}
      {info && info.scans.length > 0 && (
        <Card>
          <CardHeader title="Geçmiş taramalar" subtitle="Haftalık işaretli taramalar 7 günde bir kendiliğinden tekrarlanır; her işletme ve kelime için yalnızca son tarama takipte kalır." />
          <ul className="mt-2 divide-y divide-border text-sm">
            {info.scans.map((s, i) => {
              const sum = summarizeGrid(s.cells);
              // Aynı işletme + kelimenin bir önceki taraması: ilk 3 değişimi.
              const prev = info.scans.slice(i + 1).find((o) => o.keyword.toLocaleLowerCase("tr") === s.keyword.toLocaleLowerCase("tr") && o.place.name === s.place.name);
              const diff = prev ? sum.top3 - summarizeGrid(prev.cells).top3 : null;
              return (
                <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                  <button type="button" className="min-w-0 flex-1 text-left hover:text-accent" onClick={() => setView(s)}>
                    <span className="block truncate font-medium">{s.keyword} · {s.place.name}</span>
                    <span className="block text-xs text-sub">{new Date(s.createdAt).toLocaleDateString("tr-TR")} · {s.size}×{s.size}, {s.radiusKm} km · ilk 3'te {sum.top3}/{sum.points}{sum.avgRank != null ? ` · ort. ${String(sum.avgRank).replace(".", ",")}` : ""}
                      {diff != null && diff !== 0 && <span className={diff > 0 ? " text-seo-ink" : " text-danger-ink"}> · önceki taramaya göre {diff > 0 ? "+" : ""}{diff} nokta</span>}
                    </span>
                  </button>
                  <label className="flex items-center gap-1.5 text-xs text-sub" title="7 günde bir aynı ayarla otomatik tekrar taranır">
                    <input type="checkbox" checked={s.weekly} onChange={(e) => post({ action: "weekly", id: s.id, weekly: e.target.checked }).then(load).catch(() => undefined)} className="h-3.5 w-3.5 accent-[#4f00ff]" />
                    Haftalık
                  </label>
                  <button type="button" className="text-xs text-sub hover:text-danger-ink" onClick={() => post({ action: "delete", id: s.id }).then(() => (view?.id === s.id && setView(null), load())).catch(() => undefined)}>Sil</button>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
