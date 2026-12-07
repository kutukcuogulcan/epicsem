import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient, deleteClient, listClients } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { projectLimitError } from "@/lib/usage-guard";
import { readableZodError } from "@/lib/zod-error";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  return NextResponse.json({ clients: await listClients(user.id) });
}

const brandSchema = z.object({ name: z.string().min(1), domain: z.string().min(1) });
const createSchema = z.object({
  name: z.string().min(1),
  domain: z.string().min(1),
  competitors: z.array(brandSchema).max(8).default([]),
  notes: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });

  let parsed;
  try {
    parsed = createSchema.parse(await req.json());
  } catch (err) {
    return NextResponse.json({ error: readableZodError(err) }, { status: 400 });
  }
  const limitErr = await projectLimitError(user.id);
  if (limitErr) return NextResponse.json({ error: limitErr }, { status: 402 });
  const client = await createClient(user.id, parsed);
  return NextResponse.json({ client });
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
  await deleteClient(user.id, parsed.id);
  return NextResponse.json({ ok: true });
}
