import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, isSharedAccount } from "@/lib/auth";
import { getAgencyBrand, setAgencyBrand } from "@/lib/db";
import { isValidShareLogo, shareColorOk } from "@/lib/share-brand";

/** GET — hesaba kayıtlı ajans logosu ve rengi (ayrı uç: logo büyük, /api/auth/me her sayfada çağrılır). */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  // Ortak hesapta saklanmaz (ziyaretçiler arasında sızmasın).
  return NextResponse.json(isSharedAccount(user.email) ? { logo: null, color: null } : await getAgencyBrand(user.id));
}

/** PATCH {logo?, color?} — boş dize temizler. */
export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  if (isSharedAccount(user.email)) return NextResponse.json({ ok: true, stored: false });
  const b = z
    .object({
      logo: z.string().refine((v) => v === "" || isValidShareLogo(v), "Logo PNG, JPG ya da WebP olmalı ve 110 KB'ı geçmemeli").optional(),
      color: z.string().refine((v) => v === "" || shareColorOk(v), "Bu renk beyaz zeminde okunmuyor").optional(),
    })
    .safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: b.error.issues[0]?.message ?? "Geçersiz istek" }, { status: 400 });
  await setAgencyBrand(user.id, { logo: b.data.logo, color: b.data.color?.toLowerCase() });
  return NextResponse.json({ ok: true, stored: true });
}
