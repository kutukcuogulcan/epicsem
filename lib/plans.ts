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

/** Açık erişimde tarayıcı başına açılan misafir alanları: çerezini silen yeni alan açabildiği için AI kotası küçük
 * (20 soruluk bir kurulum testi × 2 motor + AI özeti sığar). Kalıcı kullanıcıya plan elle verilir (users.plan). */
// Kurulum 3 adım harcar: 9 = misafir ayda 3 site deneyebilir (toplam harcamayı misafir ortak kotası sınırlar).
export const GUEST_LIMITS: PlanLimits = { engineQueries: 50, contentGenerations: 3, promptSuggestions: 5, onboardingSetup: 9 };

/** Bütün misafir alanlarının ayda TOPLAM harcayabileceği (sahibin API bütçesini korur). GUEST_POOL_QUERIES ile değişir. */
export function guestPoolLimits(): PlanLimits {
  const q = Number(process.env.GUEST_POOL_QUERIES) || 200;
  return { engineQueries: q, contentGenerations: Math.ceil(q / 7), promptSuggestions: Math.ceil(q / 4), onboardingSetup: Math.ceil(q / 4) };
}

export function limitsForPlan(plan: string): PlanLimits {
  if (plan === "guest") return GUEST_LIMITS;
  if (plan === "owner") return { engineQueries: 1e9, contentGenerations: 1e9, promptSuggestions: 1e9, onboardingSetup: 1e9 };
  return PLAN_LIMITS[plan as PlanId] ?? PLAN_LIMITS[DEFAULT_PLAN];
}

export function planLabel(plan: string): string {
  if (plan === "guest") return "Deneme";
  if (plan === "owner") return "Sahip";
  return PLAN_META[plan as PlanId]?.label ?? PLAN_META.free.label;
}
