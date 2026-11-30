"use client";

import { useEffect, useState } from "react";
import type { Owner, YtQuestion } from "@/lib/youtube-visibility";
import { BTN1, Card, CardHeader } from "@/components/ui";

interface Cited {
  id: string;
  url: string;
  answers: number;
  prompts: string[];
  title: string;
  channel: string;
  owner: Owner;
}
interface Summary {
  questions: number;
  ownIn: number;
  rivalIn: number;
  topChannels: { name: string; count: number; owner: Owner }[];
}
const TONE: Record<Owner, string> = { sen: "bg-seo/10 text-seo-ink", rakip: "bg-danger/10 text-danger-ink", diğer: "bg-muted text-sub" };

/** YouTube görünürlüğü: takip edilen sorularda YouTube'un ilk videoları kimin + AI cevaplarının kaynak gösterdiği videolar. */
export function YouTubeVisibility() {
  const [d, setD] = useState<{ configured?: boolean; cited?: Cited[]; results?: YtQuestion[] | null; summary?: Summary | null; none?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/geo/youtube").then((r) => (r.ok ? r.json() : null)).then(setD).catch(() => setD(null));
  }, []);

  async function scan() {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/geo/youtube", { method: "POST" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "YouTube araması yapılamadı");
      setD((x) => ({ ...x, results: j.results, summary: j.summary }));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "YouTube araması yapılamadı");
    } finally {
      setBusy(false);
    }
  }

  if (!d || d.none) return null;
  const s = d.summary;
  return (
    <Card>
      <CardHeader
        title="YouTube'da kim görünüyor?"
        subtitle="AI asistanları (özellikle Gemini ve Google AI Overviews) cevaplarında YouTube videolarını sık kaynak gösterir. Takip ettiğin sorular YouTube'da aranır; ilk 10 videoda senin, rakiplerinin ve başkalarının kanalları ayrılır. Sahiplik kanal adına göredir."
        action={!d.results && d.configured ? <button type="button" onClick={scan} disabled={busy} className={BTN1}>{busy ? "Aranıyor…" : "YouTube'da ara (10 soru)"}</button> : undefined}
      />
      {err && <p className="mt-2 text-sm text-danger-ink">{err}</p>}
      {!d.configured && !d.results && (
        <p className="mt-3 text-sm text-sub">
          YouTube araması için ücretsiz bir Google API anahtarı gerekiyor: Google Cloud&apos;da <b>YouTube Data API v3</b>&apos;ü etkinleştir ve anahtarı Render&apos;da <code>YOUTUBE_API_KEY</code> olarak ekle (PageSpeed için aldığın anahtar da olur).
        </p>
      )}
      {s && d.results && (
        <>
          <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-sm text-ink">
            {s.questions} sorunun {s.ownIn} tanesinde senin bir videon ilk 10&apos;da; rakiplerin {s.rivalIn} soruda var.
            {s.ownIn === 0 ? " Bu sorulara cevap veren kısa videolar AI cevaplarında kaynak olma şansını artırır." : ""}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {s.topChannels.map((c) => (
              <span key={c.name} className={`rounded-md px-2 py-0.5 text-xs font-medium ${TONE[c.owner]}`}>{c.name} · {c.count}</span>
            ))}
          </div>
          <ul className="mt-4 space-y-3">
            {d.results.map((q) => (
              <li key={q.question} className="text-sm">
                <div className="text-ink">{q.question}</div>
                <div className="text-xs text-sub">
                  {q.ownRank ? `Senin videon ${q.ownRank}. sırada` : "İlk 10'da videon yok"}
                  {" · ilk 3: "}
                  {q.videos.slice(0, 3).map((v, i) => (
                    <span key={v.id}>
                      {i ? ", " : ""}
                      <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noreferrer" className="hover:underline">{v.channel}</a>
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="mt-4 border-t border-border pt-3">
        <div className="text-sm font-medium text-ink">AI cevaplarının kaynak gösterdiği videolar</div>
        {!d.cited?.length ? (
          <p className="mt-1 text-sm text-sub">Son testte hiçbir AI cevabı YouTube videosu kaynak göstermedi.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {d.cited.map((v) => (
              <li key={v.id} className="text-sm">
                <a href={v.url} target="_blank" rel="noreferrer" className="text-ink hover:underline">{v.title || v.url}</a>
                <div className="text-xs text-sub">
                  <span className={`mr-1 rounded px-1.5 py-0.5 font-medium ${TONE[v.owner]}`}>{v.owner}</span>
                  {v.channel} · {v.answers} cevapta · Soru: {v.prompts[0]}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
