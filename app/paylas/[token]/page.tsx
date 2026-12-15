import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { GeoReportView } from "@/components/tool/GeoReportView";
import { MonthlyReportView } from "@/components/tool/MonthlyReportView";
import { ProspectReportView, type ProspectSnapshot } from "@/components/tool/ProspectReportView";
import { ReputationShareView, type ReputationSnapshot } from "@/components/tool/ReputationShareView";
import { ArticleShareView, type ArticleSnapshot } from "@/components/tool/ArticleShareView";
import { SharePasswordGate } from "@/components/tool/SharePasswordGate";
import { getShareLink, getShareSnapshot, recordShareView } from "@/lib/db";
import { isPreviewBot, shareCookieName, shareCookieOk } from "@/lib/share-link";
import { viewerUserId } from "@/lib/auth";
import { hexToRgbVar, shareColorOk } from "@/lib/share-brand";

type Props = { params: Promise<{ token: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const link = await getShareLink((await params).token).catch(() => null);
  // Yazı onayı müşteriye gider: sekme başlığında altyapı adı geçmez.
  const by = link?.whiteLabel || link?.kind === "yazi" ? link.agency : link?.agency ?? "Epicsem";
  return { title: `${link?.kind === "yazi" ? "Onayınıza sunulan yazı" : "AI görünürlük raporu"}${by ? ` | ${by}` : ""}`, robots: { index: false, follow: false } };
}

/** Girişsiz, salt okunur rapor (paylaşım linki): son test raporu ya da aylık rapor. Şifreliyse önce şifre sorulur. Link geçersizse bileşen hata gösterir. */
export default async function SharedReport({ params }: Props) {
  const { token } = await params;
  const link = await getShareLink(token).catch(() => null);
  const jar = await cookies();
  const open = !link || shareCookieOk(token, link.passwordHash, jar.get(shareCookieName(token))?.value);
  if (link && open && !isPreviewBot((await headers()).get("user-agent"))) {
    const owner = (await viewerUserId()) === link.userId;
    if (!owner) await recordShareView(token).catch(() => {}); // sayaç raporu engellemesin
  }
  return (
    <main className="min-h-screen px-4 py-8" style={link?.color && shareColorOk(link.color) ? ({ "--accent": hexToRgbVar(link.color) } as React.CSSProperties) : undefined}>
      {/* Logo yoksa ajans adı zaten "Hazırlayan" satırında; başlıkta tekrar edilmez. */}
      {link && open && link.logo && (
        <header className="mx-auto mb-6 flex max-w-4xl items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- data URL, optimize edilecek bir şey yok */}
          {link.logo && <img src={link.logo} alt={link.agency ? `${link.agency} logosu` : "Ajans logosu"} className="h-10 max-w-[180px] object-contain" />}
          {link.agency && <span className="text-sm font-semibold">{link.agency}</span>}
        </header>
      )}
      {!open ? <SharePasswordGate token={token} /> : link?.kind === "yazi" ? <ArticleShareView data={(await getShareSnapshot(token).catch(() => null)) as ArticleSnapshot | null} token={token} />: link?.kind === "itibar" ? <ReputationShareView data={(await getShareSnapshot(token).catch(() => null)) as ReputationSnapshot | null} token={token} /> : link?.kind === "satis" ? <ProspectReportView data={(await getShareSnapshot(token).catch(() => null)) as ProspectSnapshot | null} token={token} /> : link?.kind === "aylik" ? <MonthlyReportView shareToken={token} /> : <GeoReportView shareToken={token} />}
      {/* Yazı onayı müşteriye gider: altyapı imzası ve kayıt çağrısı gösterilmez. */}
      {link && !link.whiteLabel && link.kind !== "yazi" && (
        <p className="mx-auto mt-10 max-w-4xl text-center text-xs text-sub">
          <a href="/" className="hover:underline">Epicsem</a> ile hazırlandı
          {/* Ajans adı varsa rapor ajansın satış aracı; ajansın müşterisine Epicsem'e kayıt çağrısı yapılmaz. */}
          {!link.agency && (
            <span className="share-tools">
              {" · "}
              <a href="/ai-gorunurluk-testi?ref=paylasilan-rapor" className="font-medium text-accent hover:underline">Kendi markanızı ücretsiz ölçün</a>
            </span>
          )}
        </p>
      )}
    </main>
  );
}
