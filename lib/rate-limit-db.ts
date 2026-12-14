import { hitRateLimit } from "@/lib/db";
import { rateLimit, type RateLimitResult } from "@/lib/rate-limit";

/** Giriş/kayıt gibi kötüye kullanıma açık uç noktalar için kalıcı limit; DB'ye ulaşılamazsa bellekteki limite düşer. */
export async function rateLimitShared(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
  try {
    const { count, resetAt } = await hitRateLimit(key, windowMs);
    return { allowed: count <= limit, limit, remaining: Math.max(0, limit - count), resetAt };
  } catch {
    return rateLimit(key, limit, windowMs);
  }
}
