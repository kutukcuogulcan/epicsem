import { Card, CardHeader, StatCard } from "@/components/ui";
import { ENGINE_META } from "@/lib/engine-meta";
import { REVIEW_KIND_LABEL, type ReputationReport } from "@/lib/reputation";

const engineName = (e: string) => ENGINE_META[e]?.name ?? e;
export const tone = (s: number | null) => (s == null ? { label: "Anılmadı", cls: "text-sub" } : s >= 60 ? { label: "Olumlu", cls: "text-accent" } : s >= 45 ? { label: "Nötr", cls: "text-ink/70" } : { label: "Olumsuz", cls: "text-danger-ink" });

/** İtibar raporu gövdesi: uygulamada (/itibar) ve paylaşım linkinde (/paylas) aynı. Hook yok. */
export function ReputationReportBody({ r }: { r: ReputationReport }) {
  const reviewSources = r.sources.filter((s) => s.kind === "complaint" || s.kind === "community" || s.kind === "review" || s.kind === "marketplace");
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="AI'ın genel tonu" value={<span className={tone(r.sentiment).cls}>{tone(r.sentiment).label}</span>} hint={r.sentiment == null ? "cevaplarda marka geçmedi" : `${r.sentiment}/100 · 50 nötr · kelime tabanlı yaklaşık ölçü`} />
        <StatCard label="Yorum / şikâyet kaynağı" value={reviewSources.length} hint="AI'ın kaynak gösterdiği site" />
        <StatCard label="Olumsuz ifade" value={r.negatives.length} hint={`${r.answers} cevapta`} />
      </div>

      <Card>
        <CardHeader title="Motorlara göre ton" />
        <div className="grid gap-3 sm:grid-cols-3">
          {r.byEngine.map((e) => (
            <div key={e.engine} className="rounded-xl border border-border p-3 text-sm">
              <div className="font-medium" style={{ color: ENGINE_META[e.engine]?.color }}>{engineName(e.engine)}</div>
              <div className={`mt-1 ${tone(e.sentiment).cls}`}>{tone(e.sentiment).label}{e.sentiment != null && <span className="text-sub"> · {e.sentiment}/100</span>}</div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader title="AI'ın dayandığı siteler" subtitle="Şikâyet ve forum sitelerindeki konuları cevaplamak, AI'ın markanı anlatışını değiştirir." />
        {r.sources.length === 0 ? (
          <p className="text-sm text-sub">Bu cevaplarda kaynak gösterilmedi (bazı motorlar kaynak vermez).</p>
        ) : (
          <ul className="divide-y divide-border text-sm">
            {r.sources.map((s) => (
              <li key={s.domain} className="flex items-center justify-between gap-3 py-2">
                <span className="truncate text-ink">{s.domain}</span>
                <span className="flex shrink-0 items-center gap-3 text-xs">
                  <span className={s.kind === "complaint" ? "text-danger-ink" : "text-sub"}>{REVIEW_KIND_LABEL[s.kind]}</span>
                  <span className="w-14 text-right tabular-nums text-sub">{s.count} cevap</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {r.negatives.length > 0 && (
        <Card>
          <CardHeader title="AI'ın kullandığı olumsuz ifadeler" subtitle="Markanın geçtiği cümlelerden" />
          <ul className="space-y-2 text-sm">
            {r.negatives.map((n) => (
              <li key={n.term}>
                <span className="badge badge-critical mr-2">{n.term}</span>
                <span className="text-ink/70">{n.example}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        <CardHeader title="Sorular ve cevaplar" />
        <div className="space-y-5">
          {r.questions.map((q) => (
            <div key={q.text}>
              <div className="text-sm font-medium text-ink">{q.text}</div>
              <ul className="mt-2 space-y-2">
                {q.answers.map((a, i) => (
                  <li key={i} className="rounded-xl border border-border p-3 text-sm">
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium" style={{ color: ENGINE_META[a.engine]?.color }}>{engineName(a.engine)}</span>
                      <span className={tone(a.sentiment).cls}>{tone(a.sentiment).label}</span>
                    </div>
                    <p className="text-ink/80">{a.excerpt ?? "Cevapta markanın adı geçmedi."}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
