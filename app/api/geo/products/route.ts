import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getGeoOpportunities, getLatestGeoRunFull, listGeoRunsJson, saveGeoOpportunities } from "@/lib/db";
import { getActiveProject } from "@/lib/project-context";
import { countProducts, enrichProducts, productExcerpts, productPrompt, productShare, shoppingCards, type ProductRow } from "@/lib/product-visibility";
import { isRetailSource } from "@/lib/source-type";
import { QuotaError, runSmallAiJson } from "@/lib/ai-small";
import { rateLimit } from "@/lib/rate-limit";

export const maxDuration = 120;
const keyOf = (at: string) => `products:${at}`;

async function latest(userId: number) {
  const p = await getActiveProject(userId);
  const geo = p ? ((await getLatestGeoRunFull(userId, p.domain)) ?? (await getLatestGeoRunFull(userId, `www.${p.domain}`))) : null;
  return geo && !geo.demoMode && geo.runs.length ? { p: p!, geo } : null;
}

/** Ayrıntı (ilk sıra, fiyat, mağaza, soru) her okumada cevaplardan hesaplanır: eski kayıtlarda da görünür, AI harcamaz. */
function detail(rows: ProductRow[] | null, l: NonNullable<Awaited<ReturnType<typeof latest>>>) {
  if (!rows) return null;
  const manual = l.p.settings?.sourceTypes ?? {};
  const brands = [l.geo.brand.name, ...(l.p.competitors.length ? l.p.competitors : l.geo.competitors).map((c) => c.name)];
  return enrichProducts(rows, l.geo.runs, (d, urls) => manual[d] === "Retail" || (manual[d] == null && isRetailSource(d, urls)), brands);
}

/** Son 90 günün gerçek testlerinde, bugünkü ürün listesine göre ürün geçen cevap oranı (eskiden yeniye). AI harcamaz. */
async function trend(userId: number, l: NonNullable<Awaited<ReturnType<typeof latest>>>, rows: ProductRow[] | null) {
  if (!rows?.length) return [];
  const tests = (await listGeoRunsJson(userId, l.geo.brand.domain, 90)).filter((t) => !t.demo && t.runs.length);
  const names = rows.map((r) => r.name), own = rows.filter((r) => r.own).map((r) => r.name);
  return tests.reverse().map((t) => productShare(t.createdAt, t.runs, names, own));
}

/** ChatGPT arayüzünün alışveriş kartları (AI harcamaz; yalnız DataForSEO ChatGPT cevaplarında veri var). */
const cards = (l: NonNullable<Awaited<ReturnType<typeof latest>>>) => shoppingCards(l.geo.runs, [l.geo.brand.name, ...l.p.aliases], l.p.domain);

/** GET — son test için kayıtlı ürün görünürlüğü (yoksa null). */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  const l = await latest(user.id);
  if (!l) return NextResponse.json({ products: null });
  const rows = await getGeoOpportunities<ProductRow[]>(user.id, l.geo.brand.domain, keyOf(l.geo.createdAt));
  return NextResponse.json({ products: detail(rows, l), trend: await trend(user.id, l, rows), answers: l.geo.runs.length, brand: l.geo.brand.name, shopping: cards(l) });
}

/** POST — cevaplardan ürünleri çıkar (1 AI sorgusu, test başına bir kez), kodla say ve kaydet. */
export async function POST() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  if (!rateLimit(`products:${user.id}`, 10, 60 * 60 * 1000).allowed) return NextResponse.json({ error: "Saatte en fazla 10 analiz yapılabilir." }, { status: 429 });
  const l = await latest(user.id);
  if (!l) return NextResponse.json({ error: "Önce gerçek bir GEO testi çalıştır." }, { status: 400 });
  const key = keyOf(l.geo.createdAt);
  const cached = await getGeoOpportunities<ProductRow[]>(user.id, l.geo.brand.domain, key);
  if (cached) return NextResponse.json({ products: detail(cached, l), trend: await trend(user.id, l, cached), answers: l.geo.runs.length, brand: l.geo.brand.name, shopping: cards(l) });
  const competitors = (l.p.competitors.length ? l.p.competitors : l.geo.competitors).map((c) => c.name);
  const excerpts = productExcerpts(l.geo.runs, [l.geo.brand.name, ...l.p.aliases, ...competitors]);
  if (!excerpts) return NextResponse.json({ products: [], answers: l.geo.runs.length, brand: l.geo.brand.name, shopping: cards(l) });
  try {
    const raw = await runSmallAiJson(user.id, productPrompt(l.geo.brand.name, l.p.aliases, competitors, excerpts));
    const products = countProducts(raw, l.geo.runs, l.geo.brand.name);
    await saveGeoOpportunities(user.id, l.geo.brand.domain, key, products);
    return NextResponse.json({ products: detail(products, l), trend: await trend(user.id, l, products), answers: l.geo.runs.length, brand: l.geo.brand.name, shopping: cards(l) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Ürünler çıkarılamadı" }, { status: e instanceof QuotaError ? 402 : 500 });
  }
}
