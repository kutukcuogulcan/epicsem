import { getIntegration } from "@/lib/db";
import { ga4, serviceAccount } from "@/lib/google-sa";
import { ga4AiReportBody, ga4HostsBody, ga4TotalBody, hostMatches, parseGa4Rows, summarizeAiTraffic, type AiTrafficReport } from "@/lib/ai-traffic";

export type AiTrafficState =
  | { status: "no-sa" }
  | { status: "not-connected" }
  | { status: "other-site"; hosts: string[] }
  | { status: "error"; error: string }
  | { status: "ok"; report: AiTrafficReport };

// shortcut: süreç içi 1 saatlik önbellek (GA4 kotası korunsun); çok sunuculu olunca veritabanına taşı.
const cache = new Map<string, { at: number; v: AiTrafficState }>();

/** Aylık rapor için GA4 AI trafiği; GA4 mülkü projenin sitesine ait değilse veri verilmez. */
export async function loadAiTraffic(userId: number, domain: string, days: number): Promise<AiTrafficState> {
  if (!serviceAccount()) return { status: "no-sa" };
  const integ = await getIntegration(userId, "google_analytics").catch(() => null);
  const propertyId = (integ?.config.propertyId ?? "").trim();
  if (!propertyId || integ?.config._status !== "ok") return { status: "not-connected" };
  const key = `${userId}:${propertyId}:${domain}:${days}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 3600_000) return hit.v;
  let v: AiTrafficState;
  try {
    const [hostsRes, ai, total] = await Promise.all([ga4(propertyId, ga4HostsBody(days)), ga4(propertyId, ga4AiReportBody(days)), ga4(propertyId, ga4TotalBody(days))]);
    const hosts = ((hostsRes.rows ?? []) as { dimensionValues?: { value?: string }[] }[]).map((r) => r.dimensionValues?.[0]?.value ?? "").filter(Boolean);
    if (!hostMatches(hosts, domain)) v = { status: "other-site", hosts: hosts.slice(0, 3) };
    else v = { status: "ok", report: summarizeAiTraffic(parseGa4Rows(ai), Number(total.rows?.[0]?.metricValues?.[0]?.value ?? 0) || null) };
  } catch (e) {
    return { status: "error", error: e instanceof Error ? e.message : "GA4 okunamadı" };
  }
  cache.set(key, { at: Date.now(), v });
  return v;
}
