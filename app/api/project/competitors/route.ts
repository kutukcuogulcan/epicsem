import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { getClient, getUserPlan, updateClient } from "@/lib/db";
import { competitorLimit } from "@/lib/plans";
import { getActiveProject } from "@/lib/project-context";
import { rateLimit } from "@/lib/rate-limit";
import { autofillCompetitors } from "@/lib/competitor-autofill";

export const maxDuration = 120;

/** POST { id } — projenin boş olan rakiplerini ve alt markalarını bulup yazar (1 AI sorgusu, siteyle doğrulanır). */
export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  if (!rateLimit(`competitor-autofill:${user.id}`, 6, 60 * 60 * 1000).allowed) return NextResponse.json({ error: "Saatlik sınıra ulaştın." }, { status: 429 });
  const p = z.object({ id: z.number() }).safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ error: "Proje gerekli." }, { status: 400 });
  const c = await getClient(user.id, p.data.id);
  if (!c) return NextResponse.json({ error: "Proje bulunamadı." }, { status: 404 });
  if (c.competitors.length && c.aliases.length) return NextResponse.json({ error: "Rakipler ve alt markalar zaten dolu." }, { status: 400 });
  await autofillCompetitors(user.id, c.id, c.domain.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, ""));
  const after = await getClient(user.id, c.id);
  return NextResponse.json({ competitors: after?.competitors ?? [], aliases: after?.aliases ?? [] });
}

const patchSchema = z.object({ add: z.object({ name: z.string().trim().min(1).max(80), domain: z.string().trim().min(3).max(120) }) });

/** PATCH { add: {name, domain} } — aktif projeye rakip ekler (paket sınırı: lib/plans.ts competitorLimit); eski testler yeni rakiple yeniden hesaplanır. */
export async function PATCH(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const b = patchSchema.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Geçersiz rakip" }, { status: 400 });
  const p = await getActiveProject(user.id);
  if (!p) return NextResponse.json({ error: "Önce bir proje seç" }, { status: 400 });
  const domain = b.data.add.domain.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
  if (p.competitors.some((c) => c.domain.toLowerCase().replace(/^www\./, "") === domain)) return NextResponse.json({ competitors: p.competitors });
  const cap = competitorLimit(await getUserPlan(user.id));
  if (p.competitors.length >= cap) return NextResponse.json({ error: `Paketinde proje başına en fazla ${cap} rakip takip edilebilir; Proje Ayarları'ndan birini çıkar.` }, { status: 400 });
  const after = await updateClient(user.id, p.id, { competitors: [...p.competitors, { name: b.data.add.name, domain }] });
  return NextResponse.json({ competitors: after?.competitors ?? [] });
}
