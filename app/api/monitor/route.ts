import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { addMonitoredPage, getLatestMonitorCheck, getUserPlan, listMonitoredPages, removeMonitoredPage } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { readableZodError } from "@/lib/zod-error";
import { getActiveProject } from "@/lib/project-context";
import { inProject } from "@/lib/on-site";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });

  const domain = (await getActiveProject(user.id))?.domain;
  const pages = await Promise.all(
    // Yalnızca aktif projenin sayfaları (başka projenin sayfası karışmasın).
    (await listMonitoredPages(user.id)).filter((page) => inProject(page, domain)).map(async (page) => ({
      ...page,
      latestCheck: await getLatestMonitorCheck(page.id),
    }))
  );
  return NextResponse.json({ pages });
}

const addSchema = z.object({
  url: z.string().min(3),
  label: z.string().optional(),
  slackWebhook: z.string().url().optional().or(z.literal("")),
});

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });

  let parsed;
  try {
    parsed = addSchema.parse(await req.json());
  } catch (err) {
    return NextResponse.json({ error: readableZodError(err) }, { status: 400 });
  }
  // Sınırsız sayfa eklenip zamanlanmış tarama şişmesin (sunucu herkesin adına binlerce siteye istek atmasın).
  const plan = await getUserPlan(user.id);
  const cap = plan === "owner" ? Infinity : plan === "agency" ? 300 : plan === "pro" ? 100 : plan === "starter" ? 30 : 10;
  if ((await listMonitoredPages(user.id)).length >= cap) return NextResponse.json({ error: `Paketinde en fazla ${cap} sayfa izlenebilir; önce bir sayfayı kaldır.` }, { status: 400 });
  // Eklenen sayfa aktif projenin listesine girer (başka sitenin sayfası olsa da).
  const page = await addMonitoredPage(user.id, parsed.url, parsed.label, parsed.slackWebhook || undefined, (await getActiveProject(user.id))?.domain ?? null);
  return NextResponse.json({ page });
}

const deleteSchema = z.object({ id: z.number() });

export async function DELETE(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });

  let parsed;
  try {
    parsed = deleteSchema.parse(await req.json());
  } catch (err) {
    return NextResponse.json({ error: readableZodError(err) }, { status: 400 });
  }
  await removeMonitoredPage(user.id, parsed.id);
  return NextResponse.json({ ok: true });
}
