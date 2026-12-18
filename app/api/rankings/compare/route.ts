import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { latestRankSerps } from "@/lib/db";
import { getActiveProject } from "@/lib/project-context";
import { compareCompetitors, discoverRivals } from "@/lib/competitor-compare";

/** GET → aktif projenin takip edilen kelimelerinde kendisi ve rakipleri: ilk 3 / ilk 10, ortalama sıra, tahmini tıklama payı. Ek arama harcamaz. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const project = await getActiveProject(user.id);
  if (!project) return NextResponse.json({ project: null });
  const rows = await latestRankSerps(user.id, project.domain);
  const own = { name: project.name, domain: project.domain };
  return NextResponse.json({
    project: { name: project.name, domain: project.domain, competitors: project.competitors.length },
    checkedAt: rows.reduce<string | null>((m, r) => (!m || r.at > m ? r.at : m), null),
    ...compareCompetitors(rows, own, project.competitors),
    discovered: discoverRivals(rows, [project.domain, ...project.competitors.map((c) => c.domain)]),
  });
}
