import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getLatestGeoRunFull } from "@/lib/db";
import { getActiveProject } from "@/lib/project-context";
import { suggestCompetitors } from "@/lib/competitor-suggest";

/** GET — son testin cevaplarında sık geçen ama takip edilmeyen olası rakipler (AI kullanmaz). */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const p = await getActiveProject(user.id);
  if (!p) return NextResponse.json({ suggestions: [] });
  const geo = (await getLatestGeoRunFull(user.id, p.domain)) ?? (await getLatestGeoRunFull(user.id, `www.${p.domain}`));
  if (!geo) return NextResponse.json({ suggestions: [] });
  return NextResponse.json({ suggestions: suggestCompetitors(geo.runs, p.domain, p.competitors.map((c) => c.domain), 6, [p.name, geo.brand.name, ...p.aliases]), full: p.competitors.length >= 8 });
}
