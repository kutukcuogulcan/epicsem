import type { Metadata } from "next";
import { cookies } from "next/headers";
import { GeoReportView } from "@/components/tool/GeoReportView";
import { MonthlyReportView } from "@/components/tool/MonthlyReportView";
import { SharePasswordGate } from "@/components/tool/SharePasswordGate";
import { getShareLink } from "@/lib/db";
import { shareCookieName, shareCookieOk } from "@/lib/share-link";

type Props = { params: Promise<{ token: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const link = await getShareLink((await params).token).catch(() => null);
  const by = link?.whiteLabel ? link.agency : link?.agency ?? "Epicsem";
  return { title: `AI görünürlük raporu${by ? ` | ${by}` : ""}`, robots: { index: false, follow: false } };
}

/** Girişsiz, salt okunur rapor (paylaşım linki): son test raporu ya da aylık rapor. Şifreliyse önce şifre sorulur. Link geçersizse bileşen hata gösterir. */
export default async function SharedReport({ params }: Props) {
  const { token } = await params;
  const link = await getShareLink(token).catch(() => null);
  const open = !link || shareCookieOk(token, link.passwordHash, (await cookies()).get(shareCookieName(token))?.value);
  return (
    <main className="min-h-screen px-4 py-8">
      {!open ? <SharePasswordGate token={token} /> : link?.kind === "aylik" ? <MonthlyReportView shareToken={token} /> : <GeoReportView shareToken={token} />}
      {link && !link.whiteLabel && (
        <p className="mx-auto mt-10 max-w-4xl text-center text-xs text-sub">
          <a href="/" className="hover:underline">Epicsem</a> ile hazırlandı
        </p>
      )}
    </main>
  );
}
