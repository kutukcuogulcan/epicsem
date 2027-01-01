import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { rankSerpHistory } from "@/lib/db";
import { getActiveProject } from "@/lib/project-context";
import { serpSensor } from "@/lib/serp-sensor";

/** GET → aktif projenin takip edilen kelimelerinde son 30 günün Google ilk 10 dalgalanması. Ek arama harcamaz. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const project = await getActiveProject(user.id);
  if (!project) return NextResponse.json({ project: null });
  return NextResponse.json({ project: { name: project.name, domain: project.domain }, ...serpSensor(await rankSerpHistory(user.id, project.domain, 30)) });
}
