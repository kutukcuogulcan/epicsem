import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { getUserPlan, saveClientSettings, updateClient } from "@/lib/db";
import { competitorLimit } from "@/lib/plans";
import { getActiveProject } from "@/lib/project-context";
import { readableZodError } from "@/lib/zod-error";

/** GET → aktif proje + ayarları. PUT { name?, domain?, competitors?, settings } → kaydet. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  try {
    return NextResponse.json({ project: await getActiveProject(user.id) });
  } catch (e) {
    console.error("[api/project/settings] GET failed:", e);
    return NextResponse.json({ error: "Proje ayarları alınamadı." }, { status: 500 });
  }
}

const str = (n: number) => z.string().max(n).optional();
const schema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  domain: z.string().trim().min(3).max(120).optional(),
  competitors: z.array(z.object({ name: z.string().trim().min(1).max(80), domain: z.string().trim().min(3).max(120) })).max(10).optional(),
  aliases: z.array(z.string().trim().min(2).max(60)).max(12).optional(),
  settings: z.object({
    description: str(1500),
    language: str(10),
    country: str(60),
    audience: str(1500),
    tone: z.enum(["professional", "friendly", "expert", "simple"]).optional(),
    address: z.enum(["siz", "sen"]).optional(),
    voiceNotes: str(1500),
    avoid: str(1000),
    products: str(3000),
    usps: str(1500),
    cta: str(300),
    stories: str(4000),
    author: str(120),
    authorBio: str(400),
    knowledge: str(20000),
    sector: str(40),
  }),
});

export async function PUT(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const p = await getActiveProject(user.id);
  if (!p) return NextResponse.json({ error: "Önce sol menüden bir proje seç ya da oluştur." }, { status: 400 });
  let b;
  try {
    b = schema.parse(await req.json());
  } catch (e) {
    return NextResponse.json({ error: readableZodError(e) }, { status: 400 });
  }
  const cap = competitorLimit(await getUserPlan(user.id));
  // Eski kayıtta sınırdan fazla rakip varsa diğer ayarlar kaydedilebilsin; yalnız sayı artamaz.
  if (b.competitors && b.competitors.length > Math.max(cap, p.competitors.length)) return NextResponse.json({ error: `Paketinde proje başına en fazla ${cap} rakip takip edilebilir.` }, { status: 400 });
  try {
    if (b.name || b.domain || b.competitors || b.aliases) await updateClient(user.id, p.id, { name: b.name, domain: b.domain, competitors: b.competitors, aliases: b.aliases ? [...new Set(b.aliases)] : undefined });
    // Birleştir: gönderilmeyen alanlar (sektör, kaynak tipleri, soru etiketleri; onboarding tekrarında ses tonu, bilgi bankası…) silinmesin.
    await saveClientSettings(user.id, p.id, { ...p.settings, ...b.settings });
    return NextResponse.json({ project: await getActiveProject(user.id) });
  } catch (e) {
    console.error("[api/project/settings] PUT failed:", e);
    return NextResponse.json({ error: "Kaydedilemedi." }, { status: 500 });
  }
}
