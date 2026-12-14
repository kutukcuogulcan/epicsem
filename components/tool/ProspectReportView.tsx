import { Card, CardHeader, StatCard } from "@/components/ui";
import { PrintButton } from "@/components/tool/PrintButton";
import { ContactButtons } from "@/components/tool/ContactButtons";
import { ENGINE_META } from "@/lib/engine-meta";
import type { FirmReport } from "@/lib/prospect-scan";

export interface ProspectSnapshot {
  report: FirmReport;
  title: string;
  country: string;
  measuredAt: string;
  agency: string | null;
  contact: string | null;
}

const engineName = (e: string) => ENGINE_META[e]?.name ?? e;

/** Satış taraması: tek firmaya giden, girişsiz okunan rapor. Veriler linkin oluşturulduğu andaki taramadan. */
export function ProspectReportView({ data, token }: { data: ProspectSnapshot | null; token?: string }) {
  if (!data?.report) return <Card className="mx-auto max-w-3xl text-sm text-sub">Bu rapor bulunamadı ya da süresi dolmuş.</Card>;
  const { report: r, agency, contact } = data;
  const names = r.byEngine.map((e) => engineName(e.engine));
  const engines = names.length > 1 ? `${names.slice(0, -1).join(", ")} ve ${names.at(-1)}` : names.join("");
  const date = new Date(data.measuredAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
  const pct = r.answers ? Math.round((r.mentioned / r.answers) * 100) : 0;
  const leader = r.rivals[0];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs font-medium uppercase tracking-wide text-sub">AI görünürlük raporu · {data.title}</div>
          <PrintButton />
        </div>
        <h1 className="text-2xl font-semibold text-ink md:text-3xl">
          {r.mentioned === 0
            ? `AI asistanları ${r.firm.name} firmasını önermiyor`
            : `${r.firm.name}, ${r.answers} AI cevabının ${r.mentioned} tanesinde geçiyor`}
        </h1>
        <p className="text-sm text-sub">
          {date} tarihinde {engines} motorlarına sektörünüzle ilgili {r.questions.length} soru sorduk ({r.answers} cevap) ve cevaplarda hangi firmaların önerildiğine baktık.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Anıldığınız cevap" value={`${r.mentioned} / ${r.answers}`} hint={r.mentioned ? `%${pct}` : "hiç anılmadınız"} />
        <StatCard label="En iyi sıranız" value={r.bestRank ? `${r.bestRank}.` : "—"} hint="listedeki firmalar arasında" />
        <StatCard label="En çok önerilen" value={leader ? leader.name : "—"} hint={leader ? `${leader.mentioned} cevapta` : "listeden kimse anılmadı"} />
      </div>

      {r.rivals.length > 0 && (
        <Card>
          <CardHeader title={r.mentioned ? "Sizinle birlikte önerilenler" : "Sizin yerinize önerilenler"} subtitle="Aynı cevaplarda anılan firmalar" />
          <ul className="space-y-2">
            {[{ name: r.firm.name, mentioned: r.mentioned, own: true }, ...r.rivals.map((x) => ({ ...x, own: false }))]
              .sort((a, b) => b.mentioned - a.mentioned)
              .map((x) => (
                <li key={x.name} className="flex items-center gap-3 text-sm">
                  <span className={`w-40 shrink-0 truncate ${x.own ? "font-semibold text-ink" : "text-ink/80"}`}>{x.name}{x.own && " (siz)"}</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <span className={`block h-full ${x.own ? "bg-accent" : "bg-ink/30"}`} style={{ width: `${r.answers ? (x.mentioned / r.answers) * 100 : 0}%` }} />
                  </span>
                  <span className="w-16 shrink-0 text-right tabular-nums text-sub">{x.mentioned} cevap</span>
                </li>
              ))}
          </ul>
        </Card>
      )}

      <Card>
        <CardHeader title="Sorulan sorular" subtitle="Her soruda en önde anılan firma" />
        <ul className="divide-y divide-border text-sm">
          {r.questions.map((q) => (
            <li key={q.text} className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:gap-4">
              <span className="flex-1 text-ink">{q.text}</span>
              <span className={`shrink-0 text-xs font-medium ${q.mentioned ? "text-accent" : "text-danger-ink"}`}>{q.mentioned ? "Anıldınız" : "Anılmadınız"}</span>
              <span className="shrink-0 text-xs text-sub sm:w-40 sm:text-right">{q.leader ? `Önde: ${q.leader}` : "Listeden kimse yok"}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <CardHeader title="AI motorlarına göre" />
        <div className="grid gap-3 sm:grid-cols-3">
          {r.byEngine.map((e) => (
            <div key={e.engine} className="rounded-xl border border-border p-3 text-sm">
              <div className="font-medium" style={{ color: ENGINE_META[e.engine]?.color }}>{engineName(e.engine)}</div>
              <div className="mt-1 tabular-nums text-ink">{e.mentioned} / {e.answers} cevapta anıldınız</div>
            </div>
          ))}
        </div>
      </Card>

      {r.quote && (
        <Card>
          <CardHeader title="AI ne dedi?" subtitle={`${engineName(r.quote.engine)} · "${r.quote.question}"`} />
          <blockquote className="border-l-2 border-accent pl-4 text-sm italic text-ink/80">{r.quote.text}</blockquote>
        </Card>
      )}

      {(agency || contact) && (
        <Card className="bg-accent/5">
          <div className="text-sm font-medium text-ink">AI asistanlarında önerilen firma olmak için neler yapılabilir?</div>
          <p className="mt-1 text-sm text-sub">
            {agency ? `${agency} bu raporu sizin için hazırladı.` : "Bu rapor sizin için hazırlandı."} Nedenlerini ve yapılacakları konuşmak için{contact ? <>: <b className="text-ink">{contact}</b></> : " bize yazın."}
          </p>
          <ContactButtons contact={contact} token={token} />
        </Card>
      )}

      <p className="text-xs text-sub">
        Yöntem: sorular {engines} motorlarına aynı gün ve aynı şekilde soruldu; sıra, cevapta ilk anılma yerine göre ve yalnız listedeki firmalar arasındadır. AI cevapları zamanla değişebilir; bu rapor {date} tarihli ölçümü gösterir.
      </p>
    </div>
  );
}
