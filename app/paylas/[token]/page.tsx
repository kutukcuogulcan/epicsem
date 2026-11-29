import { GeoReportView } from "@/components/tool/GeoReportView";

export const metadata = { title: "Paylaşılan AI görünürlük raporu | Epicsem", robots: { index: false, follow: false } };

/** Girişsiz, salt okunur rapor (paylaşım linki). Link geçersizse rapor bileşeni hata gösterir. */
export default async function SharedReport({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <main className="px-4 py-8">
      <GeoReportView shareToken={token} />
    </main>
  );
}
