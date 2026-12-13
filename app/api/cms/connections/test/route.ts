import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { readableZodError } from "@/lib/zod-error";
import { testWpConnection } from "@/lib/wordpress";
import { testShopifyConnection } from "@/lib/shopify";
import { testWebhook } from "@/lib/webhook-publish";
import { rateLimit, retryAfterSeconds } from "@/lib/rate-limit";

const bodySchema = z.object({
  platform: z.enum(["wordpress", "shopify", "webhook"]).default("wordpress"),
  siteUrl: z.string().min(1).max(200),
  authIdentifier: z.string().max(200).default(""),
  authSecret: z.string().min(1).max(300),
});

/** Tests credentials WITHOUT saving them — used by the "Test connection" button before Save. */
export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });

  const limitResult = rateLimit(`cms-test:${user.id}`, 20, 60 * 60 * 1000);
  if (!limitResult.allowed) {
    return NextResponse.json(
      { error: "Çok fazla istek. Biraz sonra tekrar dene." },
      { status: 429, headers: { "Retry-After": String(retryAfterSeconds(limitResult.resetAt)) } }
    );
  }

  let parsed;
  try {
    parsed = bodySchema.parse(await req.json());
  } catch (err) {
    return NextResponse.json({ error: readableZodError(err) }, { status: 400 });
  }

  const result =
    parsed.platform === "webhook"
      ? await testWebhook(parsed.siteUrl, parsed.authSecret)
      : parsed.platform === "shopify"
      ? await testShopifyConnection(parsed.siteUrl, parsed.authSecret)
      : await testWpConnection(parsed.siteUrl, parsed.authIdentifier, parsed.authSecret);
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
