import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isGuestAccount, isSharedAccount, requireUser } from "@/lib/auth";
import { createShareLink, getProspectScan, setShareSnapshot, shareBrandOf } from "@/lib/db";
import { firmReport } from "@/lib/prospect-scan";

/** POST {scanId, domain, days, agency?, contact?} — o firmaya özel satış raporu linki; rapor o anki taramadan sabitlenir. */
export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const b = z
    .object({
      scanId: z.number().int().positive(),
      domain: z.string().min(3).max(200),
      days: z.union([z.literal(7), z.literal(30), z.literal(90)]).default(30),
      agency: z.string().trim().max(80).optional(),
      contact: z.string().trim().max(120).optional(),
      whiteLabel: z.boolean().optional(),
    })
    .safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: b.error.issues[0]?.message ?? "Geçersiz istek" }, { status: 400 });
  const scan = await getProspectScan(user.id, b.data.scanId);
  const report = scan && firmReport(scan.runs, scan.firms, b.data.domain);
  if (!scan || !report) return NextResponse.json({ error: "Tarama ya da firma bulunamadı" }, { status: 404 });
  const anon = isGuestAccount(user.email) || isSharedAccount(user.email); // misafir başkası adına markalı sayfa açamaz (oltalama)
  const agency = anon ? null : b.data.agency || null;
  const link = await createShareLink(user.id, report.firm.domain, b.data.days, "satis", { agency, whiteLabel: !!agency && !!b.data.whiteLabel, ...(agency ? await shareBrandOf(user.id) : {}) }); // ajans adına giden linkte ajansın logosu/rengi
  await setShareSnapshot(user.id, link.token, { report, title: scan.title, country: scan.country, measuredAt: scan.createdAt, agency, contact: anon ? null : b.data.contact || null });
  return NextResponse.json({ link });
}
