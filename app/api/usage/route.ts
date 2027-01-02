import { engineAllowed } from "@/lib/integrations";
import { NextResponse } from "next/server";
import { isSharedAccount, requireUser } from "@/lib/auth";
import { countFreshApprovals, countFreshAutoDrafts, countFreshMapDrops, countFreshRankDrops, countFreshShareOpens, getUsageCount, getUserCreatedAt, getUserPlan, listEngineErrors } from "@/lib/db";
import { guestPoolLimits, limitsForPlan, planLabel, TRIAL_DAYS, TRIAL_EPOCH } from "@/lib/plans";
import { guestPoolUserId } from "@/lib/auth";
import { configuredEngines, isDemoMode } from "@/lib/geo-providers";
import { ALL_ENGINES } from "@/lib/geo-engine";

/** Powers components/UsageMeter.tsx — read-only, no side effects. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });

  const plan = await getUserPlan(user.id);
  const limits = limitsForPlan(plan);
  const [engineUsed, contentUsed, suggestUsed, onboardingUsed, analysesUsed] = await Promise.all([
    getUsageCount(user.id, "engineQueries"),
    getUsageCount(user.id, "contentGenerations"),
    getUsageCount(user.id, "promptSuggestions"),
    getUsageCount(user.id, "onboardingSetup"),
    getUsageCount(user.id, "pageAnalyses"),
  ]);

  // Deneme bitişi (misafir / kayıtlı deneme / süresi dolmuş): açılış (en erken TRIAL_EPOCH) + TRIAL_DAYS.
  const created = ["guest", "trial", "expired"].includes(plan) ? await getUserCreatedAt(user.id) : null;
  const trialEndsAt = ["guest", "trial", "expired"].includes(plan) ? new Date(Math.max(created?.getTime() ?? Date.now(), TRIAL_EPOCH) + TRIAL_DAYS * 864e5).toISOString() : null;

  return NextResponse.json({
    plan,
    trialEndsAt,
    planLabel: planLabel(plan),
    demoMode: isDemoMode(),
    // Ölçülebilen motorlar: arayüz yalnız bunları sunar (anahtarsız motor müşteriye gösterilmez).
    engines: await engineAllowed(user.id, configuredEngines(ALL_ENGINES)),
    // Platform anahtarlarının hatası (kredi bitti vb.) yalnızca sahibe gösterilir; düzeltebilecek tek kişi o.
    engineErrors: plan === "owner" ? (await listEngineErrors().catch(() => [])).filter((e) => e.engine !== "anthropic") : [],
    // Son bakıştan sonra açılan satış/itibar raporu sayısı (ortak hesapta yok: ziyaretçiler arası sızmasın).
    freshOpens: isSharedAccount(user.email) ? 0 : await countFreshShareOpens(user.id).catch(() => 0),
    freshApprovals: isSharedAccount(user.email) ? 0 : await countFreshApprovals(user.id).catch(() => 0),
    freshAutoDrafts: isSharedAccount(user.email) ? 0 : await countFreshAutoDrafts(user.id).catch(() => 0),
    mapDrops: isSharedAccount(user.email) ? 0 : await countFreshMapDrops(user.id).catch(() => 0),
    rankDrops: isSharedAccount(user.email) ? 0 : await countFreshRankDrops(user.id).catch(() => 0),
    engineQueries: { used: engineUsed, limit: limits.engineQueries },
    contentGenerations: { used: contentUsed, limit: limits.contentGenerations },
    pageAnalyses: { used: analysesUsed, limit: limits.pageAnalyses },
    promptSuggestions: { used: suggestUsed, limit: limits.promptSuggestions },
    onboardingSetup: { used: onboardingUsed, limit: limits.onboardingSetup },
    // Misafir alanları ayrıca bütün deneme alanlarının ortak aylık havuzundan düşer.
    pool: plan === "guest" ? { used: await getUsageCount(await guestPoolUserId(), "pool:engineQueries"), limit: guestPoolLimits().engineQueries } : null,
  });
}
