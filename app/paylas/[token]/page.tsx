import { GeoReportView } from "@/components/tool/GeoReportView";
import { MonthlyReportView } from "@/components/tool/MonthlyReportView";
import { getShareLink } from "@/lib/db";

export const metadata = { title: "Paylaşılan AI görünürlük raporu | Epicsem", robots: { index: false, follow: false } };

/** Girişsiz, salt okunur rapor (paylaşım linki): son test raporu ya da aylık rapor. Link geçersizse bileşen hata gösterir. */
export default async function SharedReport({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const link = await getShareLink(token).catch(() => null);
  return <main className="px-4 py-8">{link?.kind === "aylik" ? <MonthlyReportView shareToken={token} /> : <GeoReportView shareToken={token} />}</main>;
}
