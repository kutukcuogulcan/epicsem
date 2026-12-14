import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { deleteProspectScan, getProspectScan, listShareLinks } from "@/lib/db";
import { reputationScansFor, runReputationScan } from "@/lib/reputation-run";
import { getActiveProject } from "@/lib/project-context";
import { reputationChange, reputationReport } from "@/lib/reputation";
import { rateLimit, retryAfterSeconds } from "@/lib/rate-limit";

export const maxDuration = 300;

/** GET — aktif projenin itibar taramaları; GET ?id= — rapor. POST — aktif proje için yeni tarama. DELETE {id}. */
export async function GET(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!id) {
    const p = await getActiveProject(user.id);
    const scans = p ? await reputationScansFor(user.id, p.domain) : [];
    return NextResponse.json({ project: p ? { name: p.name, domain: p.domain } : null, scans: scans.map(({ id, createdAt }) => ({ id, createdAt })) });
  }
  const scan = await getProspectScan(user.id, id);
  if (!scan || scan.kind !== "itibar") return NextResponse.json({ error: "Tarama bulunamadı" }, { status: 404 });
  // Bir önceki tarama: ton değişimi ve yeni çıkan şikâyet/forum kaynakları için.
  const all = await reputationScansFor(user.id, scan.firms[0].domain);
  const prevRow = all[all.findIndex((x) => x.id === id) + 1];
  const prevScan = prevRow ? await getProspectScan(user.id, prevRow.id) : null;
  const prev = prevScan ? reputationReport(prevScan.runs, prevScan.firms[0]) : null;
  const report = reputationReport(scan.runs, scan.firms[0]);
  return NextResponse.json({
    brand: scan.firms[0],
    createdAt: scan.createdAt,
    report,
    change: prev && prevScan ? reputationChange(prev, report, prevScan.createdAt) : null,
    links: await listShareLinks(user.id, scan.firms[0].domain, "itibar"),
  });
}

export async function POST() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const p = await getActiveProject(user.id);
  if (!p) return NextResponse.json({ error: "Önce bir proje seç" }, { status: 400 });
  const rl = rateLimit(`reputation:${user.id}`, 6, 60 * 60 * 1000);
  if (!rl.allowed) return NextResponse.json({ error: "Saatte en fazla 6 itibar taraması yapılabilir." }, { status: 429, headers: { "Retry-After": String(retryAfterSeconds(rl.resetAt)) } });
  try {
    return NextResponse.json({ id: await runReputationScan(user.id, p) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Tarama yapılamadı" }, { status: (e as { status?: number }).status ?? 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const id = Number((await req.json().catch(() => ({}))).id);
  if (!id) return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  await deleteProspectScan(user.id, id);
  return NextResponse.json({ ok: true });
}
