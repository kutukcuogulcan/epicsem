import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { setPromptTags } from "@/lib/db";
import { getActiveProject } from "@/lib/project-context";
import { cleanTags } from "@/lib/prompt-tags";

const schema = z.object({ prompt: z.string().trim().min(3).max(600), tags: z.array(z.string()).max(20) });

/** GET — aktif projenin soru etiketleri. POST {prompt, tags} — bir sorunun etiketlerini ayarla. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const p = await getActiveProject(user.id);
  return NextResponse.json({ tags: p?.settings?.promptTags ?? {} });
}

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const b = schema.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Geçersiz etiket" }, { status: 400 });
  const p = await getActiveProject(user.id);
  if (!p) return NextResponse.json({ error: "Önce bir proje seç" }, { status: 400 });
  return NextResponse.json({ tags: await setPromptTags(user.id, p.id, b.data.prompt, cleanTags(b.data.tags)) });
}
