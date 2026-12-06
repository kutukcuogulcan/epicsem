/**
 * Plans + usage limits. Enforcement lives in lib/usage-guard.ts (unchanged call sites);
 * Ödeme yok (Stripe kaldırıldı): plan yalnızca kota sınırı içindir; users.plan elle değiştirilir.
 *
 * Bir kullanıcıya daha yüksek kota vermek için: UPDATE users SET plan = 'pro' (ya da 'agency') WHERE email = '…'.
 */

export type PlanId = "free" | "pro" | "agency";
export type PaidPlanId = Exclude<PlanId, "free">;

export interface PlanLimits {
  /** Total (prompt × engine) LLM calls per calendar month, combined across /api/geo and /api/gap. */
  engineQueries: number;
  /** /api/content/generate and /api/article-writer calls per calendar month (both are real LLM calls). */
  contentGenerations: number;
  /** /api/geo/suggest-prompts calls per calendar month — one LLM call each. */
  promptSuggestions: number;
  /** URL-first onboarding wizard's 3-call chain, counted together. */
  onboardingSetup: number;
}

export const PLAN_LIMITS: Record<PlanId, PlanLimits> = {
  free: { engineQueries: 300, contentGenerations: 20, promptSuggestions: 30, onboardingSetup: 30 },
  pro: { engineQueries: 3000, contentGenerations: 150, promptSuggestions: 300, onboardingSetup: 150 },
  agency: { engineQueries: 15000, contentGenerations: 750, promptSuggestions: 1500, onboardingSetup: 750 },
};

export interface PlanMeta {
  id: PlanId;
  label: string;
  tagline: string;
  features: string[];
}

export const PLAN_META: Record<PlanId, PlanMeta> = {
  free: {
    id: "free",
    label: "Ücretsiz",
    tagline: "Denemek ve tek marka için",
    features: ["Tüm araçlar", "Aylık 300 AI motor sorgusu", "Aylık 20 içerik üretimi", "Sınırsız SEO + AXO audit"],
  },
  pro: {
    id: "pro",
    label: "Pro",
    tagline: "Büyüyen markalar için",
    features: ["Ücretsizdeki her şey", "Aylık 3.000 AI motor sorgusu", "Aylık 150 içerik üretimi", "Öncelikli izleme"],
  },
  agency: {
    id: "agency",
    label: "Ajans",
    tagline: "Birden çok müşteri yöneten ajanslar için",
    features: ["Pro'daki her şey", "Aylık 15.000 AI motor sorgusu", "Aylık 750 içerik üretimi", "White-label PDF raporlar"],
  },
};

export const PAID_PLANS: PaidPlanId[] = ["pro", "agency"];
export const DEFAULT_PLAN: PlanId = "free";

export type UsageMetric = keyof PlanLimits;

export function isPlanId(v: string): v is PlanId {
  return v === "free" || v === "pro" || v === "agency";
}

const UNLIMITED: PlanLimits = { engineQueries: 1e9, contentGenerations: 1e9, promptSuggestions: 1e9, onboardingSetup: 1e9 };
/** 7 günlük deneme (ücretli paketi olmayan her hesap: misafir ve kayıtlı): kurulum + 2-3 tam test sığar. */
export const TRIAL_DAYS = 7;
export const TRIAL_LIMITS: PlanLimits = { engineQueries: 200, contentGenerations: 5, promptSuggestions: 10, onboardingSetup: 6 };
const NONE: PlanLimits = { engineQueries: 0, contentGenerations: 0, promptSuggestions: 0, onboardingSetup: 0 };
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
  return { engineQueries: q, contentGenerations: Math.ceil(q / 7), promptSuggestions: Math.ceil(q / 4), onboardingSetup: Math.ceil(q / 4) };
}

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
  return PLAN_META[plan as PlanId]?.label ?? PLAN_META.free.label;
}
