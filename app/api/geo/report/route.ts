import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getGeoOpportunities, listActionItems, saveGeoOpportunities } from "@/lib/db";
import { getActiveProject } from "@/lib/project-context";
import { KINDS, LAYOUT_KEY, sanitizeLayout } from "@/lib/report-layout";
import { loadReportData } from "@/lib/geo-report-data";
import { aioReport } from "@/lib/aio-run";
import { summaryKey, type GeoSummary } from "@/lib/geo-summary-write";

/** Rapora giren açık sayfa / site / dış kaynak işleri (otomatik kontrol). */
const siteItemsOf = async (userId: number, domain: string) =>
  (await listActionItems(userId, domain).catch(() => []))
    .filter((x) => x.status === "open" && /^(sayfa|teknik|kaynak|aio) /.test(x.key))
    .slice(0, 12)
    .map((x) => ({ title: x.title, why: x.why, impact: x.impact }));

/** GET /api/geo/report — aktif projenin son GEO testinden kodla rapor, önceki testle fark ve (yazılmışsa) AI özeti. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const d = await loadReportData(user.id);
  if (!d) return NextResponse.json({ report: null });
  const summary = await getGeoOpportunities<GeoSummary>(user.id, d.domain, summaryKey(d.createdAt)).catch(() => null);
  const layout = sanitizeLayout(await getGeoOpportunities(user.id, d.domain, LAYOUT_KEY).catch(() => null));
  return NextResponse.json({ ...d, summary, siteItems: await siteItemsOf(user.id, d.domain), aio: await aioReport(user.id, d.domain), layout });
}

/** PUT {layout, kind?: "rapor"|"aylik"} — aktif projenin rapor düzenini (blok sırası, notlar) kaydeder; sabitlenmemiş paylaşım linkleri de bunu izler. */
export async function PUT(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const p = await getActiveProject(user.id);
  if (!p) return NextResponse.json({ error: "Önce bir proje seç" }, { status: 400 });
  const b = await req.json().catch(() => null);
  const kind = b?.kind === "aylik" ? "aylik" : "rapor";
  const layout = sanitizeLayout(b?.layout, kind);
  await saveGeoOpportunities(user.id, p.domain, KINDS[kind].key, layout);
  // Kayıt anında var olan bloklar: sonradan eklenen bölüm "yeni" diye bildirilir, bilerek çıkarılan tekrar önerilmez.
  await saveGeoOpportunities(user.id, p.domain, `${KINDS[kind].key}:known`, Object.keys(KINDS[kind].blocks));
  return NextResponse.json({ layout });
}
