/**
 * Plans + usage limits. Enforcement lives in lib/usage-guard.ts (unchanged call sites);
 * Ödeme yok (Stripe kaldırıldı): plan yalnızca kota sınırı içindir; users.plan elle değiştirilir.
 *
 * Bir kullanıcıya daha yüksek kota vermek için: UPDATE users SET plan = 'pro' (ya da 'agency') WHERE email = '…'.
 */

export type PlanId = "free" | "starter" | "pro" | "agency";
export type PaidPlanId = Exclude<PlanId, "free">;

export interface PlanLimits {
  /** Total (prompt × engine) LLM calls per calendar month, combined across /api/geo and /api/gap. */
  engineQueries: number;
  /** Yazı üretimi (editör, içerik, kampanya) — ayda. */
  contentGenerations: number;
  /** Sayfa Analizi (/api/article-writer) — ayda. */
  pageAnalyses: number;
  /** Meta, şema, alt metin üretici (/api/generators) — sayfa/ay. */
  metaGenerations: number;
  /** /api/geo/suggest-prompts calls per calendar month — one LLM call each. */
  promptSuggestions: number;
  /** URL-first onboarding wizard's 3-call chain, counted together. */
  onboardingSetup: number;
  /** Google AI Özeti / sıralama sorgusu (cloro ya da SerpApi) — ayda; haftalık ölçüm ≈ kelime × 4.3. */
  serpQueries: number;
}

// Fiyat sayfasındaki paketler (lib/pricing.ts): haftalık ölçüm × 3 motor ≈ soru × 13 sorgu/ay + özet, algı, kurulum payı.
// Maliyet hesabı (müşteri başı en kötü durumda ≥1.600 TL kâr): 2.1.2027 fiyatlandırma kararı.
export const PLAN_LIMITS: Record<PlanId, PlanLimits> = {
  free: { engineQueries: 300, contentGenerations: 20, pageAnalyses: 10, metaGenerations: 20, promptSuggestions: 30, onboardingSetup: 30, serpQueries: 100 },
  starter: { engineQueries: 1000, contentGenerations: 5, pageAnalyses: 10, metaGenerations: 20, promptSuggestions: 20, onboardingSetup: 10, serpQueries: 300 },
  pro: { engineQueries: 3000, contentGenerations: 30, pageAnalyses: 50, metaGenerations: 100, promptSuggestions: 60, onboardingSetup: 30, serpQueries: 900 },
  agency: { engineQueries: 6000, contentGenerations: 100, pageAnalyses: 150, metaGenerations: 300, promptSuggestions: 200, onboardingSetup: 100, serpQueries: 1800 },
};

export const PAID_PLANS: PaidPlanId[] = ["starter", "pro", "agency"];
export const DEFAULT_PLAN: PlanId = "free";

export type UsageMetric = keyof PlanLimits;

export function isPlanId(v: string): v is PlanId {
  return v === "free" || v === "starter" || v === "pro" || v === "agency";
}

const UNLIMITED: PlanLimits = { engineQueries: 1e9, contentGenerations: 1e9, pageAnalyses: 1e9, metaGenerations: 1e9, promptSuggestions: 1e9, onboardingSetup: 1e9, serpQueries: 1e9 };
/** 7 günlük deneme (ücretli paketi olmayan her hesap: misafir ve kayıtlı): kurulum + 2-3 tam test sığar. */
export const TRIAL_DAYS = 7;
export const TRIAL_LIMITS: PlanLimits = { engineQueries: 200, contentGenerations: 1, pageAnalyses: 3, metaGenerations: 5, promptSuggestions: 10, onboardingSetup: 6, serpQueries: 60 };
const NONE: PlanLimits = { engineQueries: 0, contentGenerations: 0, pageAnalyses: 0, metaGenerations: 0, promptSuggestions: 0, onboardingSetup: 0, serpQueries: 0 };
export const GUEST_LIMITS: PlanLimits = TRIAL_LIMITS;
/** Deneme saati bu tarihten önce başlamaz: özellik açılmadan önce açılmış hesaplar hemen kilitlenmesin. */
export const TRIAL_EPOCH = Date.parse("2026-12-06T00:00:00Z");

/** Deneme durumu: ücretli paket ve sahip dışında herkes açılıştan (en erken TRIAL_EPOCH) itibaren TRIAL_DAYS gün denemede. */
export function trialPlan(storedPlan: string, createdAt: Date | string | null, now = Date.now()): "trial" | "expired" | null {
  if (storedPlan !== "free" && storedPlan !== "guest") return null;
  const start = Math.max(createdAt ? new Date(createdAt).getTime() : now, TRIAL_EPOCH);
  return now - start > TRIAL_DAYS * 864e5 ? "expired" : "trial";
}

/** Bütün misafir alanlarının ayda TOPLAM harcayabileceği (çerez silip yeni alan açmak sınırsız harcama sağlamasın); GUEST_POOL_QUERIES ile değişir. */
export function guestPoolLimits(): PlanLimits {
  const q = Number(process.env.GUEST_POOL_QUERIES) || 3000;
  return { engineQueries: q, contentGenerations: Math.ceil(q / 7), pageAnalyses: Math.ceil(q / 7), metaGenerations: Math.ceil(q / 7), promptSuggestions: Math.ceil(q / 4), onboardingSetup: Math.ceil(q / 4), serpQueries: Math.ceil(q / 5) };
}

/** Kelime agent'ı (Claude Opus + web araması, çalıştırma başına ~0,3–0,6 $) için aylık gizli tavan: kullanım göstergesinde ve fiyat sayfasında yok. */
// Misafir yok: her yeni tarayıcı yeni misafir demek, tavan sınırsız çoğalırdı.
const AGENT_RUNS: Record<string, number> = { guest: 0, trial: 2, starter: 3, pro: 10, agency: 30, owner: 1e9 };
export const agentRunsPerMonth = (plan: string) => AGENT_RUNS[plan] ?? 0;

export function limitsForPlan(plan: string): PlanLimits {
  if (plan === "guest" || plan === "trial") return TRIAL_LIMITS;
  if (plan === "expired") return NONE;
  if (plan === "owner") return UNLIMITED;
  return PLAN_LIMITS[plan as PlanId] ?? PLAN_LIMITS[DEFAULT_PLAN];
}

export function planLabel(plan: string): string {
  if (plan === "guest" || plan === "trial") return "Deneme";
  if (plan === "expired") return "Deneme bitti";
  if (plan === "owner") return "Sahip";
  return ({ free: "Ücretsiz", starter: "Başlangıç", pro: "Pro", agency: "Ajans" } as Record<string, string>)[plan] ?? "Ücretsiz";
}

/** Google AI Özeti'nde takip edilebilecek en fazla kelime (fiyat sayfasındaki soru sayılarıyla aynı). */
export function aioKeywordLimit(plan: string): number {
  return ({ starter: 50, pro: 150, agency: 300, owner: 1000 } as Record<string, number>)[plan] ?? 20;
}

/** Google sıra takibinde en fazla kelime (fiyat sayfasıyla aynı). Deneme: 20; süresi dolan yeni kelime ekleyemez. */
export function rankKeywordLimit(plan: string): number {
  return ({ starter: 100, pro: 300, agency: 600, owner: 1e9, expired: 0 } as Record<string, number>)[plan] ?? 20;
}

/** Sayfa İzleme'de en fazla sayfa (fiyat sayfasıyla aynı). */
export function monitorPageLimit(plan: string): number {
  return ({ starter: 5, pro: 20, agency: 100, owner: 1e9, expired: 0 } as Record<string, number>)[plan] ?? 3;
}

/** Ortak SerpApi anahtarıyla aylık harita araması: ızgara taraması boyut² (3×3 = 9), işletme bulma 1. Deneme: tek tarama. */
export function mapSearchesPerMonth(plan: string): number {
  return ({ starter: 40, pro: 120, agency: 300, owner: 1e9, expired: 0 } as Record<string, number>)[plan] ?? 9;
}

/** Proje başına en fazla rakip (fiyat sayfasıyla aynı). */
export function competitorLimit(plan: string): number {
  return ({ pro: 5, agency: 10, owner: 10 } as Record<string, number>)[plan] ?? 3;
}

/** Her kullanıcının en eski (küçük id) `capOf(userId)` kaydını bırakır; paket düşünce fazlası taranmasın. */
export function withinCap<T extends { userId: number; id: number }>(rows: T[], capOf: (userId: number) => number): T[] {
  const seen = new Map<number, number>();
  return [...rows].sort((a, b) => a.id - b.id).filter((k) => {
    const n = (seen.get(k.userId) ?? 0) + 1;
    seen.set(k.userId, n);
    return n <= capOf(k.userId);
  });
}

/** Tüm site taramasında en fazla sayfa (fiyat sayfasıyla aynı). Deneme: 100; diğerleri 25. */
export function crawlPageLimit(plan: string): number {
  return ({ guest: 100, trial: 100, starter: 100, pro: 500, agency: 2000, owner: 2000 } as Record<string, number>)[plan] ?? 25;
}

/** Paketteki proje (marka/site) sayısı — fiyat sayfasıyla aynı. Deneme ve ücretsiz: 1. */
export function projectLimit(plan: string): number {
  return ({ pro: 3, agency: 10, owner: 1e9 } as Record<string, number>)[plan] ?? 1;
}
