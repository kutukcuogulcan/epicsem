import { getImportRun, listActionItems, listImportRuns, listRankKeywords, setActionStatus, upsertActionItems } from "@/lib/db";
import { getActiveProject } from "@/lib/project-context";
import { rankActions, rankKey, siteCrawlActions } from "@/lib/seo-actions";
import type { ActionItem } from "@/lib/action-items";
import type { BulkImportResult } from "@/types";

const norm = (d: string) => d.trim().toLowerCase().replace(/ \(kısmi\)$/, "").replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/.*$/, "");

/**
 * Taranan site bir projeyse sorunları iş listesine yazar. Taramada artık görünmeyen sorunun işi "yapıldı" olur,
 * "yapıldı" denip hâlâ duran sorun yeniden açılır (tarama doğrular); "gizle" denen dokunulmaz.
 */
export async function syncSiteActions(userId: number, r: BulkImportResult): Promise<void> {
  const p = await getActiveProject(userId, norm(r.filename));
  if (!p) return; // rakip ya da proje olmayan bir site
  const fresh = siteCrawlActions(r);
  await upsertActionItems(userId, p.domain, fresh);
  const keys = new Set(fresh.map((x) => x.key));
  for (const it of await listActionItems(userId, p.domain)) {
    if (!it.key.startsWith("site ")) continue;
    if (!keys.has(it.key) && (it.status === "open" || it.status === "doing")) await setActionStatus(userId, it.id, "done", null);
    else if (keys.has(it.key) && it.status === "done") await setActionStatus(userId, it.id, "open", null);
  }
}

/** Sıra takibindeki kolay kazanç kelimeleri iş olur; kelime ilk 3'e girince işi kendiliğinden "yapıldı". */
async function syncRankActions(userId: number, domain: string): Promise<void> {
  const kws = (await listRankKeywords(userId)).filter((k) => norm(k.domain) === domain);
  await upsertActionItems(userId, domain, rankActions(kws));
  const top3 = new Set(kws.filter((k) => k.lastPosition != null && k.lastPosition <= 3).map(rankKey));
  for (const it of await listActionItems(userId, domain))
    if ((it.status === "open" || it.status === "doing") && top3.has(it.key)) await setActionStatus(userId, it.id, "done", null);
}

/** Aktif projenin tüm işleri (GEO + teknik + sıra + dış kaynak); SEO kaynakları önce güncellenir. */
export async function projectActions(userId: number): Promise<{ domain: string | null; items: ActionItem[] }> {
  const p = await getActiveProject(userId);
  if (!p) return { domain: null, items: [] };
  await syncRankActions(userId, p.domain).catch((e) => console.error("[actions] sıra işleri", e instanceof Error ? e.message : e));
  // GEO testleri alan adını www'lı da kaydedebilir; ikisi birlikte listelenir.
  const list = async () => (await Promise.all([p.domain, `www.${p.domain}`].map((d) => listActionItems(userId, d)))).flat();
  let items = await list();
  if (!items.some((x) => x.key.startsWith("site "))) {
    // Bu özellikten önceki taramalar: son taramadan bir kez doldur.
    // shortcut: hiç sorunu olmayan sitede her açılışta son tarama yeniden okunur; yavaşlarsa işaret tut.
    const run = (await listImportRuns(userId, 50)).find((r) => norm(r.filename) === p.domain);
    const full = run ? await getImportRun(userId, run.id) : null;
    if (full) {
      await syncSiteActions(userId, full).catch((e) => console.error("[actions] site işleri", e instanceof Error ? e.message : e));
      items = await list();
    }
  }
  return { domain: p.domain, items };
}
