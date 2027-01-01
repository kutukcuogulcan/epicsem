import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getLatestCrawls } from "@/lib/db";
import { getActiveProject } from "@/lib/project-context";
import { internalLinkPlan } from "@/lib/internal-links";

/** GET → aktif projenin son site taramasından iç link planı: az link alan sayfalar ve onlara link verebilecek sayfalar. AI yok. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const project = await getActiveProject(user.id);
  if (!project) return NextResponse.json({ project: null });
  const [crawl] = await getLatestCrawls(user.id, project.domain, 1);
  if (!crawl) return NextResponse.json({ project: { domain: project.domain }, crawledAt: null });
  return NextResponse.json({ project: { domain: project.domain }, crawledAt: crawl.createdAt, ...internalLinkPlan(crawl.result.rows) });
}
