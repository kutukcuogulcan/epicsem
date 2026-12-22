import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isGuestAccount, isSharedAccount, requireUser } from "@/lib/auth";
import { createShareLink, getProspectScan, setShareSnapshot, shareBrandOf } from "@/lib/db";
import { reputationReport } from "@/lib/reputation";

/** POST {scanId, days, agency?, contact?} — itibar raporunun paylaşım linki; rapor o taramadan sabitlenir. */
export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const b = z
    .object({
      scanId: z.number().int().positive(),
      days: z.union([z.literal(7), z.literal(30), z.literal(90)]).default(30),
      agency: z.string().trim().max(80).optional(),
      contact: z.string().trim().max(120).optional(),
      whiteLabel: z.boolean().optional(),
    })
    .safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: b.error.issues[0]?.message ?? "Geçersiz istek" }, { status: 400 });
  const scan = await getProspectScan(user.id, b.data.scanId);
  if (!scan || scan.kind !== "itibar") return NextResponse.json({ error: "Tarama bulunamadı" }, { status: 404 });
  const brand = scan.firms[0];
  const anon = isGuestAccount(user.email) || isSharedAccount(user.email); // misafir başkası adına markalı sayfa açamaz (oltalama)
  const agency = anon ? null : b.data.agency || null;
  const link = await createShareLink(user.id, brand.domain, b.data.days, "itibar", { agency, whiteLabel: !!agency && !!b.data.whiteLabel, ...(agency ? await shareBrandOf(user.id) : {}) }); // ajans adına giden linkte ajansın logosu/rengi
  await setShareSnapshot(user.id, link.token, { report: reputationReport(scan.runs, brand), brand: { name: brand.name, domain: brand.domain }, questions: scan.questions, measuredAt: scan.createdAt, agency, contact: anon ? null : b.data.contact || null });
  return NextResponse.json({ link });
}
