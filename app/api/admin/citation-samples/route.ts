import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { citationSampleStats, getUserPlan, llmTrainingRows, readyCitationSamples } from "@/lib/db";
import { samplesCsv } from "@/lib/citation-samples";

/** GET /api/admin/citation-samples — sahip: atıf modeli örnek sayıları; ?format=csv eğitim verisini indirir. */
export async function GET(req: NextRequest) {
  const u = await requireUser();
  if (!u || (await getUserPlan(u.id)) !== "owner") return NextResponse.json({ error: "Bulunamadı" }, { status: 404 });
  const format = req.nextUrl.searchParams.get("format");
  if (format === "llm") {
    // Dil modeli eğitimi: satır başına bir JSON {engine, prompt, answer, createdAt}.
    const body = (await llmTrainingRows()).map((r) => JSON.stringify(r)).join("\n");
    return new NextResponse(body, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Content-Disposition": `attachment; filename="epicsem-cevaplar-${new Date().toISOString().slice(0, 10)}.jsonl"` } });
  }
  if (format !== "csv") return NextResponse.json(await citationSampleStats());
  const csv = samplesCsv(await readyCitationSamples());
  return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="epicsem-atif-ornekleri-${new Date().toISOString().slice(0, 10)}.csv"` } });
}
