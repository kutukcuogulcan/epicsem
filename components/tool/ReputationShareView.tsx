import { Card } from "@/components/ui";
import { PrintButton } from "@/components/tool/PrintButton";
import { ContactButtons } from "@/components/tool/ContactButtons";
import { ReputationReportBody } from "@/components/tool/ReputationReportBody";
import type { ReputationReport } from "@/lib/reputation";

export interface ReputationSnapshot {
  report: ReputationReport;
  brand: { name: string; domain: string };
  questions: string[];
  measuredAt: string;
  agency: string | null;
  contact: string | null;
}

/** İtibar raporu, girişsiz paylaşım linki. Veriler linkin oluşturulduğu andaki taramadan. */
export function ReputationShareView({ data, token }: { data: ReputationSnapshot | null; token?: string }) {
  if (!data?.report) return <Card className="mx-auto max-w-3xl text-sm text-sub">Bu rapor bulunamadı ya da süresi dolmuş.</Card>;
  const date = new Date(data.measuredAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs font-medium uppercase tracking-wide text-sub">AI itibar raporu · {data.brand.domain}</div>
          <PrintButton />
        </div>
        <h1 className="text-2xl font-semibold text-ink md:text-3xl">AI asistanları {data.brand.name} hakkında ne diyor?</h1>
        <p className="text-sm text-sub">{date} tarihinde AI motorlarına şu sorular soruldu: {data.questions.map((q) => `“${q}”`).join(", ")}.</p>
      </header>
      <ReputationReportBody r={data.report} />
      {(data.agency || data.contact) && (
        <Card className="bg-accent/5">
          <div className="text-sm font-medium text-ink">AI'ın markanızı anlatışı nasıl iyileştirilir?</div>
          <p className="mt-1 text-sm text-sub">
            {data.agency ? `${data.agency} bu raporu sizin için hazırladı.` : "Bu rapor sizin için hazırlandı."} Konuşmak için{data.contact ? <>: <b className="text-ink">{data.contact}</b></> : " bize yazın."}
          </p>
          <ContactButtons contact={data.contact} token={token} />
        </Card>
      )}
      <p className="text-xs text-sub">Yöntem: sorular aynı gün tüm motorlara aynı şekilde soruldu. Ton, markanın geçtiği cümlelerdeki olumlu/olumsuz ifadelere göre kelime tabanlı yaklaşık bir ölçüdür. AI cevapları zamanla değişebilir; bu rapor {date} tarihli ölçümü gösterir.</p>
    </div>
  );
}
