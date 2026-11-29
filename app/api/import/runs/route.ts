import { NextRequest, NextResponse } from "next/server";
import { getImportRun, listImportRuns } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getActiveProject } from "@/lib/project-context";
import { onSite } from "@/lib/on-site";

/** GET /api/import/runs → son taramalar (özet); ?id= → tek taramanın tam sonucu. */
export async function GET(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const idParam = req.nextUrl.searchParams.get("id");
  if (idParam) {
    const run = await getImportRun(user.id, Number(idParam));
    if (!run) return NextResponse.json({ error: "Bulunamadı" }, { status: 404 });
    return NextResponse.json(run);
  }
  // Site taramalarının adı alan adıdır: yalnızca aktif projeninkiler; yüklenen CSV/Excel dosyaları hep görünür.
  const domain = (await getActiveProject(user.id))?.domain;
  const runs = (await listImportRuns(user.id, 30)).filter((r) => /\.(csv|tsv|xlsx?)$/i.test(r.filename) || onSite(r.filename, domain));
  return NextResponse.json({ runs });
}
