import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { blockedReason, safeFetch } from "@/lib/safe-fetch";
import { missingHeadings, outline } from "@/lib/page-compare";
import { projectContextBlock } from "@/lib/project-context";
import { QuotaError, runSmallAiJson } from "@/lib/ai-small";
import { rateLimit } from "@/lib/rate-limit";
import { optimizePrompt, parseEdits } from "@/lib/page-optimize";

export const maxDuration = 120;
const UA = "Mozilla/5.0 (compatible; EpicsemBot/1.0; +https://epicsem-web.onrender.com)";
const schema = z.object({ rival: z.string().url(), own: z.string().url() });

async function load(url: string) {
  const r = await safeFetch(url, { redirect: "follow", headers: { "User-Agent": UA } }, { timeoutMs: 15_000, maxBytes: 5_000_000 });
  const b = blockedReason(r);
  if (b) throw new Error(`${url}: ${b}`);
  if (!r.ok) throw new Error(`${url} açılamadı (HTTP ${r.status})`);
  return outline(await r.text(), url);
}

/** POST {rival, own} — kendi sayfan için, rakip sayfasına dayalı somut düzenleme önerileri (1 AI sorgusu). */
export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  if (!rateLimit(`page-optimize:${user.id}`, 15, 60 * 60 * 1000).allowed) return NextResponse.json({ error: "Saatlik sınıra ulaştın." }, { status: 429 });
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Rakip ve kendi sayfa adresi gerekli" }, { status: 400 });
  try {
    const [rival, own] = await Promise.all([load(p.data.rival), load(p.data.own)]);
    const context = await projectContextBlock(user.id);
    const raw = await runSmallAiJson(user.id, optimizePrompt(own, rival, missingHeadings(rival, own), context));
    // Bilinen bilgi: kendi sayfanın metni + marka bağlamı (bilgi bankası, ürünler…); dışındaki rakamlar işaretlenir.
    return NextResponse.json({ edits: parseEdits(raw, rival.text, `${own.text}\n${context}`) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Öneri çıkarılamadı" }, { status: e instanceof QuotaError ? 402 : 502 });
  }
}
