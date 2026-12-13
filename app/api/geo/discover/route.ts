import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { discoverBrandFromUrl } from "@/lib/brand-discovery";
import { isDemoMode } from "@/lib/geo-providers";
import { requireUser } from "@/lib/auth";
import { readableZodError } from "@/lib/zod-error";
import { rateLimit, retryAfterSeconds } from "@/lib/rate-limit";
import { checkQuota, consumeQuota, quotaExceededMessage } from "@/lib/usage-guard";

const bodySchema = z.object({ url: z.string().min(3), language: z.enum(["tr", "en"]).default("tr") });

/** POST /api/geo/discover — step 1 of the URL-first onboarding wizard: fetch the real page
 * and extract a brand profile + suggested competitors. See lib/brand-discovery.ts. */
export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });

  const limitResult = rateLimit(`geo-discover:${user.id}`, 20, 60 * 60 * 1000);
  if (!limitResult.allowed) {
    return NextResponse.json(
      { error: "Çok fazla istek: saatte en fazla 20 işlem. Biraz sonra tekrar dene." },
      { status: 429, headers: { "Retry-After": String(retryAfterSeconds(limitResult.resetAt)) } }
    );
  }

  let parsed;
  try {
    parsed = bodySchema.parse(await req.json());
  } catch (err) {
    return NextResponse.json({ error: readableZodError(err) }, { status: 400 });
  }

  const demoMode = isDemoMode();
  if (!demoMode) {
    const quota = await checkQuota(user.id, "onboardingSetup", 1);
    if (!quota.allowed) {
      return NextResponse.json({ error: quotaExceededMessage("onboardingSetup", quota, 1) }, { status: 402 });
    }
  }

  try {
    const result = await discoverBrandFromUrl(parsed.url, parsed.language);
    if (!demoMode) await consumeQuota(user.id, "onboardingSetup", 1);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Brand discovery failed" }, { status: 500 });
  }
}
