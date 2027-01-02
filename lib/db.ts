import { Pool } from "pg";
import { isShareLinkValid } from "./share-link";
import { isValidShareLogo, shareColorOk } from "./share-brand";
import { parsePromptLine } from "./prompt-line";
import { trialPlan } from "./plans";
import type {
  BulkImportResult,
  CmsConnection,
  CmsPlatform,
  ContentDraft,
  GeneratedArticle,
  GeoRunResult,
  GeoVisibilitySummary,
  SeoAuditResult,
  SourceDomainStat,
  SourceDomainType,
  TopicVisibility,
} from "@/types";
import type { ContentBrief } from "@/lib/content-brief";
import { isRankDrop, type SerpSnap } from "@/lib/rank-explain";
import type { GridCell } from "@/lib/map-grid";
import type { PageChange, PageSnap } from "@/lib/page-diff";
import { citabilityOfMarkdown } from "@/lib/citability";
import { openSecret, sealSecret } from "./secret-box";
import { recountWithAliases } from "@/lib/alias-recount";
import type { ActionItem, ActionStatus } from "@/lib/action-items";

/**
 * Persistence layer — Postgres via `pg` (node-postgres), connected through DATABASE_URL.
 *
 * This used to run on node:sqlite (a local file), which is fine for a single dev
 * machine but cannot survive as a real SaaS: a hosting platform's filesystem is either
 * ephemeral (serverless) or tied to one instance/volume, and a live product needs its
 * data reachable from wherever the app is actually running, 24/7. Postgres is what
 * every mainstream host (Render, Railway, Fly, a plain VPS) can give you as a managed,
 * persistent, network-reachable database, so that's what this now targets.
 *
 * Every data table is scoped by user_id (see lib/auth.ts for the auth/session layer
 * that produces it) — this became a multi-tenant SaaS on 2026-08-27, so nothing here
 * is safe to query without a user id in hand.
 */

// Yalnızca bilgi amaçlı kaydedilir; artırmak artık hiçbir tabloyu silmez.
const SCHEMA_VERSION = 6;

let pool: Pool | null = null;

function getPool(): Pool {
  if (pool) return pool;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set — Postgres connection string is required (see .env.example)."
    );
  }
  pool = new Pool({
    connectionString,
    // Managed Postgres (Render/Railway/etc.) terminates TLS with a cert that isn't in
    // Node's default trust store; rejectUnauthorized:false still encrypts the
    // connection, it just skips CA verification, which is the standard pattern for
    // these providers. Local/dev Postgres usually has no TLS listener at all, so SSL
    // stays off outside production.
    ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
  });
  return pool;
}

async function one<T = any>(sql: string, params: any[] = []): Promise<T | null> {
  const { rows } = await getPool().query(sql, params);
  return (rows[0] as T) ?? null;
}

async function many<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  const { rows } = await getPool().query(sql, params);
  return rows as T[];
}

async function exec(sql: string, params: any[] = []): Promise<void> {
  await getPool().query(sql, params);
}

/** Sağlık kontrolü: DB'ye ulaşılıyor mu (şema kurmaz). */
export async function pingDb(): Promise<void> {
  await getPool().query("SELECT 1");
}

function toIso(v: unknown): string {
  if (v instanceof Date) return v.toISOString();
  return String(v);
}

let schemaReady: Promise<void> | null = null;

/** Every exported function calls this first — cheap after the first call (cached promise). */
function ensureSchema(): Promise<void> {
  if (!schemaReady)
    schemaReady = initSchema()
      .then(() => migrateGeoSummariesV2().catch((e) => console.error("[db] geo özet göçü başarısız:", e)))
      .then(() => sealExistingSecrets().catch((e) => console.error("[db] sır şifreleme göçü başarısız:", e)))
      .then(() => migrateGeoRebuildV2().catch((e) => console.error("[db] geo yeniden hesaplama göçü başarısız:", e)))
      .then(() => revokeOwnerPasswordSessions().catch((e) => console.error("[db] sahip oturumları silinemedi:", e)))
      .catch((e) => {
        schemaReady = null; // bir sonraki istek yeniden denesin; geçici bir bağlantı hatası siteyi restart'a kadar düşürmesin
        throw e;
      });
  return schemaReady;
}

/**
 * Bir kerelik: eski GEO testlerinin marka özetlerini kayıtlı ham cevaplardan yeniden hesaplar.
 * Eski özette rakip görünürlüğü yanlıştı ("rakip VE sen anıldın" sayılıyordu, pozisyon olarak
 * senin pozisyonun yazılıyordu); Genel Bakış ile GEO sayfası bu yüzden farklı sayı gösteriyordu.
 */
/** SECRETS_KEY tanımlıysa, eskiden düz yazılmış sırları bir kez şifreler (yeni kayıtlar zaten şifreli yazılır). */
async function sealExistingSecrets(): Promise<void> {
  if (!process.env.SECRETS_KEY) return;
  if (await one(`SELECT 1 FROM _meta WHERE k = 'secrets_sealed_v1'`, [])) return;
  let n = 0;
  for (const r of await many<any>(`SELECT id, auth_secret FROM cms_connections WHERE auth_secret NOT LIKE 'enc:v1:%'`, [])) {
    await exec(`UPDATE cms_connections SET auth_secret = $1 WHERE id = $2`, [sealSecret(r.auth_secret), r.id]);
    n++;
  }
  const hasInt = await one(`SELECT 1 FROM information_schema.tables WHERE table_name = 'user_integrations'`, []);
  for (const r of hasInt ? await many<any>(`SELECT user_id, provider, secrets_json FROM user_integrations WHERE secrets_json NOT LIKE 'enc:v1:%'`, []) : []) {
    await exec(`UPDATE user_integrations SET secrets_json = $1 WHERE user_id = $2 AND provider = $3`, [sealSecret(r.secrets_json), r.user_id, r.provider]);
    n++;
  }
  await exec(`INSERT INTO _meta (k, v) VALUES ('secrets_sealed_v1', $1) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v`, [String(n)]);
}

async function migrateGeoSummariesV2(): Promise<void> {
  const done = await one<{ v: string }>(`SELECT v FROM _meta WHERE k = 'geo_summaries_v2'`);
  if (done) return;
  const { summarizeVisibility, computeShareOfVoice } = await import("./geo-engine");
  const rows = await many<any>(`SELECT id, brand_name, brand_domain, summaries_json, runs_json, competitors_json FROM geo_runs WHERE runs_json IS NOT NULL`);
  let n = 0;
  for (const r of rows) {
    try {
      const runs = JSON.parse(r.runs_json || "[]");
      if (!Array.isArray(runs) || !runs.length) continue;
      const old: GeoVisibilitySummary[] = JSON.parse(r.summaries_json || "[]");
      const norm = (d: string) => String(d || "").replace(/^www\./i, "").toLowerCase();
      let comps: { name: string; domain: string }[] = r.competitors_json ? JSON.parse(r.competitors_json) : [];
      if (!comps.length) comps = old.filter((s) => norm(s.domain) !== norm(r.brand_domain)).map((s) => ({ name: s.brand, domain: s.domain }));
      const summaries = computeShareOfVoice(summarizeVisibility(runs, [{ name: r.brand_name, domain: r.brand_domain }, ...comps]))
        .sort((a, b) => b.visibility - a.visibility)
        .map((x, i) => ({ ...x, rank: i + 1 }));
      await exec(`UPDATE geo_runs SET summaries_json = $1 WHERE id = $2`, [JSON.stringify(summaries), r.id]);
      n++;
    } catch {
      /* bozuk satır: eski özet kalır */
    }
  }
  await exec(`INSERT INTO _meta (k, v) VALUES ('geo_summaries_v2', $1) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v`, [String(n)]);
}

/** Bir kerelik: eski testleri güncel rakipler, alt markalar ve kaynak tipleriyle (E-ticaret, alt alan adları) yeniden kur. v2: kaynak tipleri; v3: fiyat sayfaları artık E-ticaret değil; v4: .org.tr kamu kurumları, haber siteleri. */
/** Bir kerelik: sahip hesabının şifresi kodda açıktı; o şifreyle açılmış olabilecek bütün oturumlar silinir (sahip, linki yeniden açar). */
async function revokeOwnerPasswordSessions(): Promise<void> {
  if (await one(`SELECT v FROM _meta WHERE k = 'owner_sessions_revoked_v1'`)) return;
  await exec(`DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email = 'demo@epicsem.local')`, []);
  await exec(`INSERT INTO _meta (k, v) VALUES ('owner_sessions_revoked_v1', '1') ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v`, []);
}

async function migrateGeoRebuildV2(): Promise<void> {
  if (await one(`SELECT v FROM _meta WHERE k = 'geo_rebuild_v4'`)) return;
  const clients = await many<any>(`SELECT * FROM clients WHERE competitors_json IS NOT NULL AND competitors_json <> '[]'`);
  for (const r of clients) await rebuildGeoRuns(r.user_id, rowToClient(r)).catch(() => undefined);
  await exec(`INSERT INTO _meta (k, v) VALUES ('geo_rebuild_v4', $1) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v`, [String(clients.length)]);
}

async function initSchema(): Promise<void> {
  const p = getPool();
  await p.query(`CREATE TABLE IF NOT EXISTS _meta (k TEXT PRIMARY KEY, v TEXT)`);

  // Gerçek kullanıcı verisi var: tablolar asla silinmez. Şema değişikliği yalnızca ekleyerek yapılır (ADD COLUMN IF NOT EXISTS).

  await p.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name TEXT,
      plan TEXT NOT NULL DEFAULT 'free',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS usage_counters (
      user_id INTEGER NOT NULL,
      period TEXT NOT NULL,
      metric TEXT NOT NULL,
      count INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, period, metric),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

    CREATE TABLE IF NOT EXISTS audit_runs (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL,
      url TEXT NOT NULL,
      score INTEGER NOT NULL,
      ai_crawl_score INTEGER NOT NULL,
      word_count INTEGER NOT NULL,
      has_schema INTEGER NOT NULL,
      blocked_bots INTEGER NOT NULL,
      issue_count INTEGER NOT NULL,
      result_json TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS idx_audit_runs_user_url ON audit_runs(user_id, url);

    CREATE TABLE IF NOT EXISTS geo_runs (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL,
      brand_name TEXT NOT NULL,
      brand_domain TEXT NOT NULL,
      demo_mode INTEGER NOT NULL,
      summaries_json TEXT NOT NULL,
      source_distribution_json TEXT NOT NULL,
      topic_breakdown_json TEXT NOT NULL DEFAULT '[]',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS idx_geo_runs_user_domain ON geo_runs(user_id, brand_domain);
    ALTER TABLE geo_runs ADD COLUMN IF NOT EXISTS runs_json TEXT;
    ALTER TABLE geo_runs ADD COLUMN IF NOT EXISTS competitors_json TEXT;
    ALTER TABLE geo_runs ADD COLUMN IF NOT EXISTS country TEXT;
    ALTER TABLE geo_runs ADD COLUMN IF NOT EXISTS missing_engines TEXT;

    CREATE TABLE IF NOT EXISTS gap_runs (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL,
      brand_name TEXT NOT NULL,
      brand_domain TEXT NOT NULL,
      gap_matrix_json TEXT NOT NULL,
      summaries_json TEXT NOT NULL,
      demo_mode INTEGER NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS idx_gap_runs_user_domain ON gap_runs(user_id, brand_domain);

    CREATE TABLE IF NOT EXISTS share_links (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      domain TEXT NOT NULL,
      kind TEXT NOT NULL DEFAULT 'rapor',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      expires_at TIMESTAMPTZ NOT NULL,
      revoked_at TIMESTAMPTZ
    );
    ALTER TABLE share_links ADD COLUMN IF NOT EXISTS password_hash TEXT;
    ALTER TABLE share_links ADD COLUMN IF NOT EXISTS agency TEXT;
    ALTER TABLE share_links ADD COLUMN IF NOT EXISTS white_label BOOLEAN NOT NULL DEFAULT false;
    ALTER TABLE share_links ADD COLUMN IF NOT EXISTS logo TEXT;
    ALTER TABLE share_links ADD COLUMN IF NOT EXISTS color TEXT;
    ALTER TABLE share_links ADD COLUMN IF NOT EXISTS snapshot JSONB;
    ALTER TABLE share_links ADD COLUMN IF NOT EXISTS snapshot_at TIMESTAMPTZ;
    ALTER TABLE share_links ADD COLUMN IF NOT EXISTS views INT NOT NULL DEFAULT 0;
    ALTER TABLE share_links ADD COLUMN IF NOT EXISTS last_viewed_at TIMESTAMPTZ;
    ALTER TABLE share_links ADD COLUMN IF NOT EXISTS contact_clicks INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE share_links ADD COLUMN IF NOT EXISTS approval TEXT;
    ALTER TABLE share_links ADD COLUMN IF NOT EXISTS approval_note TEXT;
    ALTER TABLE share_links ADD COLUMN IF NOT EXISTS approval_at TIMESTAMPTZ;

    CREATE TABLE IF NOT EXISTS ref_events (
      ref TEXT NOT NULL,
      event TEXT NOT NULL,
      period TEXT NOT NULL,
      count INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (ref, event, period)
    );

    CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      reset_at TIMESTAMPTZ NOT NULL
    );

    CREATE TABLE IF NOT EXISTS prospect_scans (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      country TEXT NOT NULL DEFAULT 'TR',
      questions JSONB NOT NULL,
      firms JSONB NOT NULL,
      runs JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS idx_prospect_scans_user ON prospect_scans(user_id, created_at DESC);
    ALTER TABLE prospect_scans ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'satis';

    CREATE TABLE IF NOT EXISTS monitored_pages (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL,
      url TEXT NOT NULL,
      label TEXT,
      slack_webhook TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE(user_id, url)
    );
    -- Tablo oluştuktan sonra: boş veritabanında ALTER önce gelirse kurulum hata verir.
    ALTER TABLE monitored_pages ADD COLUMN IF NOT EXISTS project_domain TEXT;

    CREATE TABLE IF NOT EXISTS monitor_checks (
      id SERIAL PRIMARY KEY,
      monitored_page_id INTEGER NOT NULL,
      score INTEGER NOT NULL,
      ai_crawl_score INTEGER NOT NULL,
      blocked_bots_json TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      FOREIGN KEY (monitored_page_id) REFERENCES monitored_pages(id)
    );
    CREATE INDEX IF NOT EXISTS idx_monitor_checks_page ON monitor_checks(monitored_page_id);
    ALTER TABLE monitor_checks ADD COLUMN IF NOT EXISTS snapshot_json TEXT;
    ALTER TABLE monitor_checks ADD COLUMN IF NOT EXISTS changes_json TEXT;

    CREATE TABLE IF NOT EXISTS alerts (
      id SERIAL PRIMARY KEY,
      monitored_page_id INTEGER NOT NULL,
      message TEXT NOT NULL,
      acknowledged INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      FOREIGN KEY (monitored_page_id) REFERENCES monitored_pages(id)
    );

    CREATE TABLE IF NOT EXISTS import_runs (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL,
      filename TEXT NOT NULL,
      row_count INTEGER NOT NULL,
      summary_json TEXT NOT NULL,
      result_json TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_import_runs_user ON import_runs(user_id);
    CREATE TABLE IF NOT EXISTS crawl_jobs (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      started_at BIGINT NOT NULL,
      url TEXT NOT NULL,
      max_pages INTEGER NOT NULL,
      done INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL,
      run_id INTEGER,
      error TEXT,
      heartbeat_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS cms_connections (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL,
      platform TEXT NOT NULL DEFAULT 'wordpress',
      label TEXT NOT NULL,
      site_url TEXT NOT NULL,
      auth_identifier TEXT NOT NULL DEFAULT '',
      auth_secret TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_cms_connections_user ON cms_connections(user_id);

    CREATE TABLE IF NOT EXISTS local_generations (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL,
      kind TEXT NOT NULL,
      business TEXT NOT NULL,
      input TEXT NOT NULL,
      output TEXT NOT NULL,
      rating INTEGER,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_local_generations_user ON local_generations(user_id);

    CREATE TABLE IF NOT EXISTS brand_knowledge (
      user_id INTEGER PRIMARY KEY,
      content TEXT NOT NULL DEFAULT '',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS content_drafts (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL,
      source_url TEXT NOT NULL,
      article_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      published_connection_id INTEGER,
      published_post_url TEXT,
      published_edit_url TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_content_drafts_user ON content_drafts(user_id);

    CREATE TABLE IF NOT EXISTS clients (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      domain TEXT NOT NULL,
      competitors_json TEXT NOT NULL DEFAULT '[]',
      notes TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS idx_clients_user ON clients(user_id);
    ALTER TABLE clients ADD COLUMN IF NOT EXISTS aliases_json TEXT NOT NULL DEFAULT '[]';
  `);

  await p.query(
    `INSERT INTO _meta (k, v) VALUES ('schema_version', $1)
     ON CONFLICT (k) DO UPDATE SET v = excluded.v`,
    [String(SCHEMA_VERSION)]
  );

  // Additive migrations — run every boot, never gated behind SCHEMA_VERSION (which
  // drops every table). Safe on an already-running instance with real rows in it.
  // published_at backs the Overview dashboard's "Generated vs Published" activity
  // chart: content_drafts.created_at alone can't tell you when a draft was actually
  // published, only when it was written.
  await p.query(`ALTER TABLE content_drafts ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ`);
  await p.query(`ALTER TABLE gap_runs ADD COLUMN IF NOT EXISTS content_briefs_json TEXT NOT NULL DEFAULT '[]'`);

  // Billing (Stripe) — additive. users.plan stays the single source of truth for limits;
  // these columns just let the webhook map a Stripe customer/subscription back to a user.
  await p.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT`);
  await p.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT`);
  await p.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS subscription_status TEXT`);
  await p.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS agency_name TEXT`);
  await p.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS agency_logo TEXT`);
  await p.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS agency_color TEXT`);
  await p.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS share_opens_seen_at TIMESTAMPTZ`);
  await p.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS approvals_seen_at TIMESTAMPTZ`);
  await p.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS signup_ref TEXT`);
  await p.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS current_period_end TIMESTAMPTZ`);
  await p.query(`CREATE INDEX IF NOT EXISTS users_stripe_customer_idx ON users (stripe_customer_id)`);

  // Campaign mode — "set it and forget it" content generation, the Arvow-style piece
  // still missing after Overview + real cron monitoring. Deliberately narrower than
  // Arvow's own autoblog though: a campaign never invents a topic. Each run pulls the
  // next not-yet-drafted content gap from this domain's most recent real Gap Analysis
  // (see getLatestGapRunBriefs) and always lands as a draft (lib/content-generator.ts's
  // existing [NEEDS: ...] / draft-only rules apply unchanged) — same review gate as a
  // manually-generated article, just triggered by GitHub Actions cron instead of a click.
  await p.query(`
    CREATE TABLE IF NOT EXISTS campaigns (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL,
      brand_name TEXT NOT NULL,
      brand_domain TEXT NOT NULL,
      frequency TEXT NOT NULL DEFAULT 'weekly',
      status TEXT NOT NULL DEFAULT 'active',
      last_run_at TIMESTAMPTZ,
      last_run_note TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_campaigns_user ON campaigns(user_id);
  `);
  // Autoblog — kampanyalar artık üç kaynaktan konu alabilir: Gap Analysis (varsayılan),
  // bir RSS/Atom beslemesi ya da kullanıcının yazdığı anahtar kelime kuyruğu.
  await p.query(`ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'gap'`);
  await p.query(`ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS config_json TEXT NOT NULL DEFAULT '{}'`);
  await p.query(`ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS posts_per_run INTEGER NOT NULL DEFAULT 1`);
  await p.query(`ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS format TEXT NOT NULL DEFAULT 'article'`);
  await p.query(`ALTER TABLE content_drafts ADD COLUMN IF NOT EXISTS campaign_id INTEGER`);
  // Yazının ait olduğu proje sitesi (Genel Bakış ve Tüm Yazılar proje bazlı süzülsün diye).
  await p.query(`ALTER TABLE content_drafts ADD COLUMN IF NOT EXISTS site TEXT`);
  // Yayın durumu: remote-draft (sitede taslak) | scheduled | published | error
  await p.query(`ALTER TABLE content_drafts ADD COLUMN IF NOT EXISTS publish_state TEXT`);
  await p.query(`ALTER TABLE content_drafts ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ`);
  await p.query(`ALTER TABLE content_drafts ADD COLUMN IF NOT EXISTS publish_error TEXT`);
  // Onay kuyruğu + içerik takvimi: onaylanma zamanı ve planlanan yayın günü.
  await p.query(`ALTER TABLE content_drafts ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ`);
  await p.query(`ALTER TABLE content_drafts ADD COLUMN IF NOT EXISTS planned_for DATE`);
  await p.query(`ALTER TABLE content_drafts ADD COLUMN IF NOT EXISTS auto_sent_at TIMESTAMPTZ`);
  // Reddedilen Autoblog konuları — taslak silinse de aynı konu tekrar üretilip kota harcanmasın.
  await p.query(`CREATE TABLE IF NOT EXISTS content_rejections (user_id INTEGER NOT NULL, source_url TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY (user_id, source_url))`);
  await p.query(`UPDATE content_drafts d SET site = lower(regexp_replace(c.brand_domain, '^(https?://)?(www\\.)?([^/]+).*$', '\\3'))
                   FROM campaigns c WHERE d.site IS NULL AND d.campaign_id = c.id`).catch(() => {});
  await p.query(`UPDATE content_drafts SET site = lower(regexp_replace(source_url, '^https?://(www\\.)?([^/]+).*$', '\\2'))
                   WHERE site IS NULL AND source_url ~ '^https?://'`);
  // Autoblog v2 — otomasyon modu, entegrasyon, rastgele saat, dil, kapak, içindekiler.
  await p.query(`ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS mode TEXT NOT NULL DEFAULT 'review'`);
  await p.query(`ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS options_json TEXT NOT NULL DEFAULT '{}'`);
  await p.query(`ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS next_run_at TIMESTAMPTZ`);
  // Beslemeler — birden fazla autoblog'un kullanabildiği konu kaynakları.
  await p.query(`
    CREATE TABLE IF NOT EXISTS feeds (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      kind TEXT NOT NULL,
      name TEXT NOT NULL,
      config_json TEXT NOT NULL DEFAULT '{}',
      items_json TEXT NOT NULL DEFAULT '[]',
      last_error TEXT,
      refreshed_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS idx_feeds_user ON feeds(user_id);
  `);
  // Sıralama takibi (SerpBear mantığı, SerpApi ile).
  await p.query(`
    CREATE TABLE IF NOT EXISTS rank_keywords (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      domain TEXT NOT NULL,
      keyword TEXT NOT NULL,
      gl TEXT NOT NULL DEFAULT 'tr',
      last_position INTEGER,
      last_url TEXT,
      last_checked_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE (user_id, domain, keyword, gl)
    );
    CREATE TABLE IF NOT EXISTS rank_history (
      id SERIAL PRIMARY KEY,
      keyword_id INTEGER NOT NULL REFERENCES rank_keywords(id) ON DELETE CASCADE,
      position INTEGER,
      url TEXT,
      checked_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS idx_rank_history_kw ON rank_history(keyword_id, checked_at);
    ALTER TABLE rank_keywords ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'serpapi';
    ALTER TABLE rank_history ADD COLUMN IF NOT EXISTS serp_json TEXT;
    ALTER TABLE rank_keywords ADD COLUMN IF NOT EXISTS dropped_at TIMESTAMPTZ;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS rank_seen_at TIMESTAMPTZ;
    CREATE TABLE IF NOT EXISTS map_scans (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      place_json TEXT NOT NULL,
      keyword TEXT NOT NULL,
      size INTEGER NOT NULL,
      radius_km REAL NOT NULL,
      cells_json TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS idx_map_scans_user ON map_scans(user_id, created_at DESC);
    ALTER TABLE map_scans ADD COLUMN IF NOT EXISTS weekly BOOLEAN NOT NULL DEFAULT false;
    ALTER TABLE map_scans ADD COLUMN IF NOT EXISTS drop_points INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE map_scans ADD COLUMN IF NOT EXISTS project_domain TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS map_seen_at TIMESTAMPTZ;
    CREATE TABLE IF NOT EXISTS citation_profiles (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      site TEXT NOT NULL,
      data_json TEXT NOT NULL DEFAULT '{}',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, site)
    );
    CREATE TABLE IF NOT EXISTS citation_status (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      site TEXT NOT NULL,
      dir_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'todo',
      listing_url TEXT,
      link_found BOOLEAN,
      checked_at TIMESTAMPTZ,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, site, dir_id)
    );
    CREATE TABLE IF NOT EXISTS backlink_cache (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      cache_key TEXT NOT NULL,
      data_json TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, cache_key)
    );
    CREATE TABLE IF NOT EXISTS user_integrations (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      provider TEXT NOT NULL,
      config_json TEXT NOT NULL DEFAULT '{}',
      secrets_json TEXT NOT NULL DEFAULT '{}',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, provider)
    );
  `);
  // Taslak kapak görselleri (markalı ücretsiz kapak ya da AI görseli).
  await p.query(`
    CREATE TABLE IF NOT EXISTS draft_covers (
      draft_id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL,
      kind TEXT NOT NULL,
      mime TEXT NOT NULL,
      data BYTEA NOT NULL,
      token TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);

  // Saved GEO prompts — a persistent per-brand prompt library (Prompts tab, re-run one
  // at a time) instead of the ad-hoc "type prompts, run the whole batch, results vanish
  // on reload" flow the GEO page started with. `branded` is stamped at save time via
  // isBrandedPrompt so the Prompts table can show a Type badge without re-deriving it;
  // last_* columns are null until the prompt has been run at least once.
  await p.query(`
    CREATE TABLE IF NOT EXISTS saved_prompts (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL,
      brand_name TEXT NOT NULL,
      brand_domain TEXT NOT NULL,
      competitors_json TEXT NOT NULL DEFAULT '[]',
      prompt_text TEXT NOT NULL,
      topic TEXT NOT NULL DEFAULT 'Genel',
      branded INTEGER NOT NULL DEFAULT 0,
      last_visibility INTEGER,
      last_sentiment INTEGER,
      last_mentioned INTEGER,
      last_run_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_saved_prompts_user_domain ON saved_prompts(user_id, brand_domain);
  `);

  // Content Hub queue — a real, persisted "what should we write next" list instead of
  // Arvow's mock-data input table. Every row must be grounded before it's created: a
  // URL for news/comparison/alternatives types (scraped, never invented — see
  // lib/content-fetch.ts), or a real Gap Analysis brief for seo-gap/listicle types
  // (brief_json, same source Campaign mode already draws from). `topic` always holds
  // the human-facing reference (the URL, or the brief's audited page URL) so the table
  // never needs a second lookup just to render a label.
  await p.query(`
    CREATE TABLE IF NOT EXISTS content_inputs (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL,
      brand_name TEXT NOT NULL,
      brand_domain TEXT NOT NULL,
      type TEXT NOT NULL,
      topic TEXT NOT NULL,
      label TEXT NOT NULL,
      brief_json TEXT,
      language TEXT NOT NULL DEFAULT 'tr',
      status TEXT NOT NULL DEFAULT 'queued',
      draft_id INTEGER,
      error TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_content_inputs_user_domain ON content_inputs(user_id, brand_domain);
  `);

  // Kart: Otomatik onboarding zinciri — durable job state for the URL-first wizard so the
  // chain (Tarama → Marka profili ‖ Rakipler → Topic'ler → Promptlar) runs server-side the
  // moment the URL is entered, without waiting on the user to click anything, and survives a
  // page refresh (the wizard just re-polls this row by id). Each step has its own
  // status/result/error instead of one shared status column, since steps run in parallel
  // (profile/competitors) and partial failure is meaningful (e.g. competitors erroring
  // shouldn't block prompts — see lib/onboarding-engine.ts).
  await p.query(`
    CREATE TABLE IF NOT EXISTS onboarding_sessions (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL,
      url TEXT NOT NULL,
      language TEXT NOT NULL DEFAULT 'tr',
      country TEXT NOT NULL DEFAULT 'Türkiye',

      crawl_status TEXT NOT NULL DEFAULT 'pending',
      crawl_result_json TEXT,
      crawl_error TEXT,

      profile_status TEXT NOT NULL DEFAULT 'pending',
      profile_result_json TEXT,
      profile_error TEXT,

      competitors_status TEXT NOT NULL DEFAULT 'pending',
      competitors_result_json TEXT,
      competitors_error TEXT,

      topics_status TEXT NOT NULL DEFAULT 'pending',
      topics_result_json TEXT,
      topics_error TEXT,

      prompts_status TEXT NOT NULL DEFAULT 'pending',
      prompts_result_json TEXT,
      prompts_error TEXT,

      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_onboarding_sessions_user ON onboarding_sessions(user_id);
  `);

  // Kart: Değişiklikte yeniden üretim (hash kontrolü) — the snapshot of the exact
  // (description, industry) pair topics_result_json was last generated from (as a hash,
  // never the raw text — nothing here needs to be human-readable) plus the exact
  // productTags list used, so a later "about to show the topics step" check can tell
  // apart "nothing changed" (show instantly), "description/industry changed" (full
  // regen) and "only a product was added/removed" (surgical topic+prompt patch) without
  // re-running any generation just to find out. Columns start NULL on existing rows
  // (pre-dating this card) — null hash is simply never equal to a freshly computed one,
  // so an old session in flight degrades to "treat as changed" on its first check here,
  // never a crash.
  await p.query(`ALTER TABLE onboarding_sessions ADD COLUMN IF NOT EXISTS topics_input_hash TEXT`);
  await p.query(`ALTER TABLE onboarding_sessions ADD COLUMN IF NOT EXISTS topics_input_products_json TEXT NOT NULL DEFAULT '[]'`);

  // Kart: Domain bazlı önbellek — aynı domain tekrar girilirse (demo, satış görüşmesi, aynı
  // firmadan ikinci kullanıcı) tüm zincirin (tarama→profil→rakipler→topic'ler→promptlar) son
  // başarılı çıktısı burada domain anahtarıyla saklanır; lib/onboarding-engine.ts'in
  // runOnboardingChain'i bu satırı bulursa hiçbir ağ/LLM çağrısı yapmadan doğrudan session'a
  // kopyalar. 7 günlük geçerlilik bir TTL kolonu yerine okuma anında updated_at üzerinden
  // kontrol edilir (bkz. getOnboardingDomainCache) — süresi geçmiş bir satır burada sessizce
  // yok sayılır, bir sonraki gerçek (cache'siz) çalışma onu zaten üzerine yazar.
  await p.query(`
    CREATE TABLE IF NOT EXISTS onboarding_domain_cache (
      domain TEXT PRIMARY KEY,
      crawl_result_json TEXT NOT NULL,
      profile_result_json TEXT NOT NULL,
      competitors_result_json TEXT NOT NULL,
      topics_result_json TEXT NOT NULL,
      prompts_result_json TEXT NOT NULL,
      topics_input_hash TEXT NOT NULL,
      topics_input_products_json TEXT NOT NULL DEFAULT '[]',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
}

// ---------------- users & sessions (see lib/auth.ts for hashing/cookie logic) ----------------

export interface UserRow {
  id: number;
  email: string;
  passwordHash: string;
  name: string | null;
  createdAt: string;
}

function rowToUser(row: any): UserRow {
  return { id: row.id, email: row.email, passwordHash: row.password_hash, name: row.name, createdAt: toIso(row.created_at) };
}

export async function createUser(email: string, passwordHash: string, name: string | null): Promise<UserRow> {
  await ensureSchema();
  const row = await one<any>(
    `INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3) RETURNING *`,
    [email, passwordHash, name]
  );
  return rowToUser(row);
}

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  await ensureSchema();
  const row = await one<any>(`SELECT * FROM users WHERE email = $1`, [email]);
  return row ? rowToUser(row) : null;
}

export async function setUserPlan(userId: number, plan: string): Promise<void> {
  await ensureSchema();
  await exec(`UPDATE users SET plan = $1 WHERE id = $2`, [plan, userId]);
}

export async function findUserById(id: number): Promise<UserRow | null> {
  await ensureSchema();
  const row = await one<any>(`SELECT * FROM users WHERE id = $1`, [id]);
  return row ? rowToUser(row) : null;
}

export async function createSession(token: string, userId: number, expiresAt: string): Promise<void> {
  await ensureSchema();
  await exec(`INSERT INTO sessions (token, user_id, expires_at) VALUES ($1, $2, $3)`, [token, userId, expiresAt]);
  await exec(`DELETE FROM sessions WHERE expires_at < now() - interval '1 day'`).catch(() => {}); // süresi dolanlar birikmesin
}

export async function getSession(token: string): Promise<{ userId: number; expiresAt: string } | null> {
  await ensureSchema();
  const row = await one<any>(`SELECT * FROM sessions WHERE token = $1`, [token]);
  return row ? { userId: row.user_id, expiresAt: toIso(row.expires_at) } : null;
}

export async function deleteSession(token: string): Promise<void> {
  await ensureSchema();
  await exec(`DELETE FROM sessions WHERE token = $1`, [token]);
}

// ---------------- audit runs ----------------

export async function saveAuditRun(userId: number, result: SeoAuditResult): Promise<void> {
  await ensureSchema();
  const blockedBots = result.meta.aiBotAccess.filter((b) => !b.allowed).length;
  await exec(
    `INSERT INTO audit_runs (user_id, url, score, ai_crawl_score, word_count, has_schema, blocked_bots, issue_count, result_json)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      userId,
      result.url,
      result.score,
      result.aiCrawlScore,
      result.meta.wordCount,
      result.meta.hasSchema ? 1 : 0,
      blockedBots,
      result.issues.length,
      JSON.stringify(result),
    ]
  );
}

export interface AuditRunSummary {
  id: number;
  url: string;
  score: number;
  aiCrawlScore: number;
  wordCount: number;
  hasSchema: boolean;
  blockedBots: number;
  issueCount: number;
  createdAt: string;
}

function rowToAuditSummary(row: any): AuditRunSummary {
  return {
    id: row.id,
    url: row.url,
    score: row.score,
    aiCrawlScore: row.ai_crawl_score,
    wordCount: row.word_count,
    hasSchema: !!row.has_schema,
    blockedBots: row.blocked_bots,
    issueCount: row.issue_count,
    createdAt: toIso(row.created_at),
  };
}

/** Araç sayfası panosu (/audit) — kullanıcının son denetimleri, eskiden yeniye. */
export async function listRecentAuditRuns(userId: number, limit = 120): Promise<AuditRunSummary[]> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT * FROM (SELECT * FROM audit_runs WHERE user_id = $1 ORDER BY id DESC LIMIT $2) r ORDER BY id ASC`,
    [userId, limit]
  );
  return rows.map(rowToAuditSummary);
}

/**
 * The run before the one just inserted, for this exact user+URL — null on a page's
 * first ever recorded run (there's nothing to compare against yet, not "compare to
 * itself").
 */
export async function getPreviousAuditRun(userId: number, url: string): Promise<AuditRunSummary | null> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT * FROM audit_runs WHERE user_id = $1 AND url = $2 ORDER BY id DESC LIMIT 2`,
    [userId, url]
  );
  if (rows.length < 2) return null;
  return rowToAuditSummary(rows[1]);
}

/** Bir alan adı (host) için en son kayıtlı denetimin tam sonucu + o URL'in geçmişi. */
export async function getLatestAuditForHost(
  userId: number,
  host: string
): Promise<{ result: SeoAuditResult; createdAt: string; history: AuditRunSummary[] } | null> {
  await ensureSchema();
  const h = host.replace(/^www\./i, "").toLowerCase();
  const row = await one<any>(
    `SELECT * FROM audit_runs WHERE user_id = $1 AND (url ILIKE $2 OR url ILIKE $3) ORDER BY id DESC LIMIT 1`,
    [userId, `%://${h}%`, `%://www.${h}%`]
  );
  if (!row) return null;
  const hist = await many<any>(`SELECT * FROM (SELECT * FROM audit_runs WHERE user_id = $1 AND url = $2 ORDER BY id DESC LIMIT 12) r ORDER BY id ASC`, [userId, row.url]);
  return { result: JSON.parse(row.result_json), createdAt: toIso(row.created_at), history: hist.map(rowToAuditSummary) };
}

// ---------------- geo runs ----------------

/** Kullanıcının elle verdiği kaynak tipleri (proje ayarı sourceTypes) koddan gelen tipin önüne geçer. */
export function applySourceTypes(dist: SourceDomainStat[], types: Record<string, SourceDomainType>): SourceDomainStat[] {
  const key = (d: string) => d.toLowerCase().replace(/^www\./, "");
  return Object.keys(types).length ? dist.map((x) => (types[key(x.domain)] ? { ...x, type: types[key(x.domain)] } : x)) : dist;
}

async function sourceTypesFor(userId: number, brandDomain: string): Promise<Record<string, SourceDomainType>> {
  const d = brandDomain.toLowerCase().replace(/^www\./, "");
  const row = await one<any>(`SELECT settings_json FROM clients WHERE user_id = $1 AND lower(regexp_replace(domain, '^(https?://)?(www\\.)?', '')) = $2 LIMIT 1`, [userId, d]).catch(() => null);
  try {
    return (JSON.parse(row?.settings_json || "{}") as ProjectSettings).sourceTypes ?? {};
  } catch {
    return {};
  }
}

/** Bir kaynağın tipini elle değiştir (type null → koddan gelen tipe dön) ve projenin eski testlerini yeniden hesapla. */
/** Bir sorunun kullanıcı etiketlerini ayarla (boş liste: etiketleri kaldır). */
export async function setPromptTags(userId: number, clientId: number, prompt: string, tags: string[]): Promise<Record<string, string[]>> {
  const s = await getClientSettings(userId, clientId);
  const map = { ...(s.promptTags ?? {}) };
  if (tags.length) map[prompt] = tags;
  else delete map[prompt];
  await saveClientSettings(userId, clientId, { ...s, promptTags: map });
  return map;
}

export async function setSourceType(userId: number, clientId: number, domain: string, type: SourceDomainType | null): Promise<void> {
  const c = await getClient(userId, clientId);
  if (!c) return;
  const s = await getClientSettings(userId, clientId);
  const types = { ...(s.sourceTypes ?? {}) };
  const key = domain.toLowerCase().replace(/^www\./, "");
  if (type) types[key] = type;
  else delete types[key];
  await saveClientSettings(userId, clientId, { ...s, sourceTypes: types });
  await rebuildGeoRuns(userId, c);
}

export async function saveGeoRun(userId: number, params: {
  brandName: string;
  brandDomain: string;
  demoMode: boolean;
  summaries: GeoVisibilitySummary[];
  sourceDistribution: SourceDomainStat[];
  topicBreakdown: TopicVisibility[];
  runs?: GeoRunResult[];
  competitors?: { name: string; domain: string }[];
  /** Anahtarı olduğu hâlde bu testte hiç cevap vermeyen motorlar (rapor "ölçülemedi" der). */
  missingEngines?: string[];
}): Promise<void> {
  await ensureSchema();
  // Ham cevaplar rakip kartları ve fırsatlar için saklanır (metin kırpılır, boyut sınırlı kalsın).
  const runsJson = params.runs
    ? JSON.stringify(params.runs.map((r) => ({ ...r, responseText: r.responseText.slice(0, 2500), citations: r.citations.slice(0, 15) })))
    : null;
  await exec(
    `INSERT INTO geo_runs (user_id, brand_name, brand_domain, demo_mode, summaries_json, source_distribution_json, topic_breakdown_json, runs_json, competitors_json, country, missing_engines)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [
      userId,
      params.brandName,
      params.brandDomain,
      params.demoMode ? 1 : 0,
      JSON.stringify(params.summaries),
      JSON.stringify(applySourceTypes(params.sourceDistribution, await sourceTypesFor(userId, params.brandDomain))),
      JSON.stringify(params.topicBreakdown),
      runsJson,
      params.competitors ? JSON.stringify(params.competitors) : null,
      params.runs?.[0]?.country ?? null,
      params.missingEngines?.length ? JSON.stringify(params.missingEngines) : null,
    ]
  );
}

/** En son (ayrıntıları saklanmış) GEO testi — rakip kartları ve fırsatlar sekmesi için. */
/** Eski kayıtlarda konu sorunun içinde kalmış ("Konu: soru", konu "Genel"): okurken konuyu çıkar, metne dokunma (trend aynı soruyla sürsün). */
function withTopics(runs: GeoRunResult[]): GeoRunResult[] {
  return runs.map((r) => (r.topic && r.topic !== "Genel" ? r : { ...r, topic: parsePromptLine(r.promptText).topic }));
}

/** country: yalnızca o ülkede ölçülmüş testler (eski kayıtlar TR). */
export async function getLatestGeoRunFull(userId: number, brandDomain?: string, country?: string): Promise<{
  createdAt: string;
  brand: { name: string; domain: string };
  competitors: { name: string; domain: string }[];
  demoMode: boolean;
  summaries: GeoVisibilitySummary[];
  sourceDistribution: SourceDomainStat[];
  topicBreakdown: TopicVisibility[];
  runs: GeoRunResult[];
  missingEngines: string[];
} | null> {
  await ensureSchema();
  const row = await one<any>(
    `SELECT * FROM geo_runs WHERE user_id = $1 AND runs_json IS NOT NULL ${brandDomain ? "AND brand_domain = $2" : ""} ${brandDomain && country ? "AND COALESCE(country, 'TR') = $3" : ""} ORDER BY id DESC LIMIT 1`,
    brandDomain ? (country ? [userId, brandDomain, country] : [userId, brandDomain]) : [userId]
  );
  if (!row) return null;
  const summaries: GeoVisibilitySummary[] = JSON.parse(row.summaries_json || "[]");
  const competitors = row.competitors_json
    ? JSON.parse(row.competitors_json)
    : summaries.filter((s) => s.domain !== row.brand_domain).map((s) => ({ name: s.brand, domain: s.domain }));
  return {
    createdAt: toIso(row.created_at),
    brand: { name: row.brand_name, domain: row.brand_domain },
    competitors,
    demoMode: !!row.demo_mode,
    summaries,
    sourceDistribution: JSON.parse(row.source_distribution_json || "[]"),
    topicBreakdown: JSON.parse(row.topic_breakdown_json || "[]"),
    runs: withTopics(JSON.parse(row.runs_json || "[]")),
    missingEngines: JSON.parse(row.missing_engines || "[]"),
  };
}

export interface GeoRunRow {
  id: number;
  brandName: string;
  brandDomain: string;
  demoMode: boolean;
  summaries: GeoVisibilitySummary[];
  topicBreakdown: TopicVisibility[];
  createdAt: string;
  /** Ölçüm ülkesi (ISO); eski kayıtlar Türkiye. */
  country: string;
}

export async function getPreviousGeoRun(userId: number, brandDomain: string): Promise<GeoRunRow | null> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT * FROM geo_runs WHERE user_id = $1 AND brand_domain = $2 ORDER BY id DESC LIMIT 2`,
    [userId, brandDomain]
  );
  if (rows.length < 2) return null;
  const row = rows[1];
  return {
    id: row.id,
    brandName: row.brand_name,
    brandDomain: row.brand_domain,
    demoMode: !!row.demo_mode,
    summaries: JSON.parse(row.summaries_json),
    topicBreakdown: row.topic_breakdown_json ? JSON.parse(row.topic_breakdown_json) : [],
    createdAt: toIso(row.created_at),
    country: row.country ?? "TR",
  };
}

/**
 * Chronological (oldest→newest) run history for this brand — powers the /geo trend
 * chart (visibility over time, one line per brand), as opposed to getPreviousGeoRun's
 * single most-recent-vs-current comparison used for the "Δ visibility" column.
 */
export async function listGeoRunHistory(userId: number, brandDomain: string, limit = 20): Promise<GeoRunRow[]> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT * FROM (
       SELECT * FROM geo_runs WHERE user_id = $1 AND brand_domain = $2 ORDER BY id DESC LIMIT $3
     ) AS recent ORDER BY id ASC`,
    [userId, brandDomain, limit]
  );
  return rows.map((row) => ({
    id: row.id,
    brandName: row.brand_name,
    brandDomain: row.brand_domain,
    demoMode: !!row.demo_mode,
    summaries: JSON.parse(row.summaries_json),
    topicBreakdown: row.topic_breakdown_json ? JSON.parse(row.topic_breakdown_json) : [],
    createdAt: toIso(row.created_at),
    country: row.country ?? "TR",
  }));
}

/** Kart: Peec tarzı Overview (/dashboard) — kullanıcının GEO testi yaptığı markalar (en son
 * çalıştırılan önce) ve seçilen markanın son `days` gündeki tüm koşuları, kaynak dağılımı
 * dahil. Grafik/tablo/kaynak kartları hep bu gerçek geo_runs satırlarından hesaplanır. */
export interface OverviewRun {
  id: number;
  createdAt: string;
  demoMode: boolean;
  summaries: GeoVisibilitySummary[];
  sourceDistribution: SourceDomainStat[];
  country: string;
}

export async function listGeoBrands(userId: number): Promise<{ brandName: string; brandDomain: string; lastRunAt: string; runs: number }[]> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT brand_domain, (array_agg(brand_name ORDER BY id DESC))[1] AS brand_name, MAX(created_at) AS last_run_at, COUNT(*) AS runs
       FROM geo_runs WHERE user_id = $1 GROUP BY brand_domain ORDER BY MAX(created_at) DESC`,
    [userId]
  );
  return rows.map((r) => ({ brandName: r.brand_name, brandDomain: r.brand_domain, lastRunAt: toIso(r.last_run_at), runs: Number(r.runs) }));
}

export async function listGeoRunsForOverview(userId: number, brandDomain: string, days = 90): Promise<OverviewRun[]> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT id, created_at, demo_mode, summaries_json, source_distribution_json, country FROM geo_runs
      WHERE user_id = $1 AND brand_domain = $2 AND created_at >= now() - ($3 || ' days')::interval
      ORDER BY id ASC LIMIT 500`,
    [userId, brandDomain, String(days)]
  );
  return rows.map((r) => ({
    id: r.id,
    createdAt: toIso(r.created_at),
    demoMode: !!r.demo_mode,
    summaries: JSON.parse(r.summaries_json),
    sourceDistribution: r.source_distribution_json ? JSON.parse(r.source_distribution_json) : [],
    country: r.country ?? "TR",
  }));
}

export interface PromptHistory {
  n: number;
  hits: number;
  tests: number;
}
/** Prompt başına son N günün bütün GEO testleri toplamı (tek testte 2 motor = 0/50/100 sorunu). Demo koşuları gerçek koşu varsa sayılmaz. */
export async function listPromptHistory(userId: number, brandDomain: string, days = 30): Promise<Record<string, PromptHistory>> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT demo_mode, runs_json FROM geo_runs
      WHERE user_id = $1 AND brand_domain = $2 AND runs_json IS NOT NULL AND created_at >= now() - ($3 || ' days')::interval
      ORDER BY id DESC LIMIT 60`,
    [userId, brandDomain, String(days)]
  );
  const real = rows.some((r) => !r.demo_mode);
  const out: Record<string, PromptHistory> = {};
  for (const r of rows) {
    if (real && r.demo_mode) continue;
    let runs: { promptText?: string; mentioned?: boolean }[] = [];
    try {
      runs = JSON.parse(r.runs_json);
    } catch {
      continue;
    }
    const seen = new Set<string>();
    for (const x of runs) {
      const k = promptKey(x.promptText ?? "");
      if (!k) continue;
      const h = (out[k] ??= { n: 0, hits: 0, tests: 0 });
      h.n++;
      if (x.mentioned) h.hits++;
      if (!seen.has(k)) (seen.add(k), h.tests++);
    }
  }
  return out;
}
export const promptKey = (t: string) => t.trim().replace(/\s+/g, " ").toLocaleLowerCase("tr");

/** SEO Asistanı için: bir alan adının son iki GEO koşusu (özet + konu kırılımı + kaynaklar). */
export async function getLatestGeoRuns(userId: number, brandDomain: string, limit = 2): Promise<{ id: number; createdAt: string; brandName: string; summaries: GeoVisibilitySummary[]; topics: { topic: string; visibility: number; mentionedCount: number; totalCount: number }[]; sources: SourceDomainStat[] }[]> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT id, created_at, brand_name, summaries_json, topic_breakdown_json, source_distribution_json FROM geo_runs WHERE user_id = $1 AND brand_domain = $2 ORDER BY id DESC LIMIT $3`,
    [userId, brandDomain, limit]
  );
  return rows.map((r) => ({
    id: r.id,
    createdAt: toIso(r.created_at),
    brandName: r.brand_name,
    summaries: JSON.parse(r.summaries_json || "[]"),
    topics: JSON.parse(r.topic_breakdown_json || "[]"),
    sources: JSON.parse(r.source_distribution_json || "[]"),
  }));
}

/** SEO Asistanı'nın site seçicisi: kullanıcının veri olan tüm alan adları. */
export async function listKnownSites(userId: number): Promise<string[]> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT d FROM (
       SELECT brand_domain AS d, MAX(created_at) AS t FROM geo_runs WHERE user_id = $1 GROUP BY brand_domain
       UNION ALL SELECT brand_domain, MAX(created_at) FROM gap_runs WHERE user_id = $1 GROUP BY brand_domain
       UNION ALL SELECT split_part(filename, ' ', 1), MAX(created_at) FROM import_runs WHERE user_id = $1 GROUP BY split_part(filename, ' ', 1)
     ) x GROUP BY d ORDER BY MAX(t) DESC LIMIT 30`,
    [userId]
  );
  return [...new Set(rows.map((r) => String(r.d).replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/.*$/, "")).filter(Boolean))];
}

/** Bir alan adının son N site taramasının tam sonucu (en yenisi önce). */
export async function getLatestCrawls(userId: number, host: string, limit = 2): Promise<{ id: number; createdAt: string; result: BulkImportResult }[]> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT id, created_at, result_json FROM import_runs WHERE user_id = $1 AND (filename = $2 OR filename LIKE $3) ORDER BY id DESC LIMIT $4`,
    [userId, host, `${host} %`, limit]
  );
  return rows.map((r) => ({ id: r.id, createdAt: toIso(r.created_at), result: JSON.parse(r.result_json) }));
}

// ---------------- araç panoları (Monitoring, Kampanyalar, Yerel, Clients) ----------------

export async function monitorOverview(userId: number) {
  await ensureSchema();
  const pages = await many<any>(
    `SELECT p.id, p.url, p.label,
            (SELECT score FROM monitor_checks c WHERE c.monitored_page_id = p.id ORDER BY id DESC LIMIT 1) AS score,
            (SELECT ai_crawl_score FROM monitor_checks c WHERE c.monitored_page_id = p.id ORDER BY id DESC LIMIT 1) AS ai,
            (SELECT score FROM monitor_checks c WHERE c.monitored_page_id = p.id ORDER BY id DESC OFFSET 1 LIMIT 1) AS prev_score,
            (SELECT created_at FROM monitor_checks c WHERE c.monitored_page_id = p.id ORDER BY id DESC LIMIT 1) AS last_at,
            (SELECT COUNT(*) FROM alerts a WHERE a.monitored_page_id = p.id AND a.acknowledged = 0) AS open_alerts
       FROM monitored_pages p WHERE p.user_id = $1 ORDER BY p.id`,
    [userId]
  );
  const series = await many<any>(
    `SELECT date_trunc('day', c.created_at) AS d, ROUND(AVG(c.score)) AS score, ROUND(AVG(c.ai_crawl_score)) AS ai, COUNT(*) AS n
       FROM monitor_checks c JOIN monitored_pages p ON p.id = c.monitored_page_id
      WHERE p.user_id = $1 AND c.created_at >= now() - interval '90 days'
      GROUP BY 1 ORDER BY 1`,
    [userId]
  );
  const alerts = await many<any>(
    `SELECT date_trunc('day', a.created_at) AS d, COUNT(*) AS n FROM alerts a JOIN monitored_pages p ON p.id = a.monitored_page_id
      WHERE p.user_id = $1 AND a.created_at >= now() - interval '90 days' GROUP BY 1 ORDER BY 1`,
    [userId]
  );
  return {
    pages: pages.map((r) => ({ id: r.id, url: r.url, label: r.label, score: r.score == null ? null : Number(r.score), ai: r.ai == null ? null : Number(r.ai), prevScore: r.prev_score == null ? null : Number(r.prev_score), lastAt: r.last_at ? toIso(r.last_at) : null, openAlerts: Number(r.open_alerts) })),
    series: series.map((r) => ({ date: toIso(r.d), score: Number(r.score), ai: Number(r.ai), checks: Number(r.n) })),
    alerts: alerts.map((r) => ({ date: toIso(r.d), count: Number(r.n) })),
  };
}

export async function campaignsOverview(userId: number) {
  await ensureSchema();
  const weeks = await many<any>(
    `SELECT date_trunc('week', created_at) AS w, COUNT(*) AS n, SUM(CASE WHEN status = 'published-to-wp' THEN 1 ELSE 0 END) AS pub
       FROM content_drafts WHERE user_id = $1 AND created_at >= now() - interval '12 weeks' GROUP BY 1 ORDER BY 1`,
    [userId]
  );
  const totals = await one<any>(
    `SELECT COUNT(*) AS drafts, SUM(CASE WHEN status = 'published-to-wp' THEN 1 ELSE 0 END) AS pub,
            SUM(CASE WHEN created_at >= now() - interval '30 days' THEN 1 ELSE 0 END) AS last30
       FROM content_drafts WHERE user_id = $1`,
    [userId]
  );
  return {
    weeks: weeks.map((r) => ({ week: toIso(r.w), drafts: Number(r.n), published: Number(r.pub ?? 0) })),
    drafts: Number(totals?.drafts ?? 0),
    published: Number(totals?.pub ?? 0),
    last30: Number(totals?.last30 ?? 0),
  };
}

export async function saveLocalGeneration(userId: number, g: { kind: string; business: string; input: string; output: string; rating?: number | null }) {
  await ensureSchema();
  await exec(`INSERT INTO local_generations (user_id, kind, business, input, output, rating) VALUES ($1, $2, $3, $4, $5, $6)`, [userId, g.kind, g.business, g.input.slice(0, 2000), g.output.slice(0, 4000), g.rating ?? null]);
}

/** Yerel sayfası — bir türün (gönderi / yorum yanıtı) üretim geçmişi, istenirse tek işletmeye göre. */
export async function listLocalGenerations(userId: number, kind: "gbp-post" | "review-reply", business?: string | null, limit = 200) {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT id, kind, business, input, output, rating, created_at FROM local_generations
      WHERE user_id = $1 AND kind = $2 AND ($3::text IS NULL OR lower(business) = lower($3)) ORDER BY id DESC LIMIT $4`,
    [userId, kind, business ?? null, limit]
  );
  return rows.map((r) => ({ id: r.id as number, kind: r.kind as string, business: r.business as string, input: r.input as string, output: r.output as string, rating: (r.rating ?? null) as number | null, createdAt: toIso(r.created_at) }));
}

export async function localOverview(userId: number) {
  await ensureSchema();
  const weeks = await many<any>(
    `SELECT date_trunc('week', created_at) AS w, SUM(CASE WHEN kind = 'gbp-post' THEN 1 ELSE 0 END) AS posts, SUM(CASE WHEN kind = 'review-reply' THEN 1 ELSE 0 END) AS replies
       FROM local_generations WHERE user_id = $1 AND created_at >= now() - interval '12 weeks' GROUP BY 1 ORDER BY 1`,
    [userId]
  );
  const ratings = await many<any>(`SELECT rating, COUNT(*) AS n FROM local_generations WHERE user_id = $1 AND kind = 'review-reply' AND rating IS NOT NULL GROUP BY rating`, [userId]);
  const recent = await many<any>(`SELECT id, kind, business, input, output, rating, created_at FROM local_generations WHERE user_id = $1 ORDER BY id DESC LIMIT 8`, [userId]);
  const totals = await one<any>(
    `SELECT SUM(CASE WHEN kind = 'gbp-post' THEN 1 ELSE 0 END) AS posts, SUM(CASE WHEN kind = 'review-reply' THEN 1 ELSE 0 END) AS replies, COUNT(DISTINCT business) AS businesses
       FROM local_generations WHERE user_id = $1`,
    [userId]
  );
  return {
    weeks: weeks.map((r) => ({ week: toIso(r.w), posts: Number(r.posts ?? 0), replies: Number(r.replies ?? 0) })),
    ratings: Object.fromEntries(ratings.map((r) => [String(r.rating), Number(r.n)])) as Record<string, number>,
    recent: recent.map((r) => ({ id: r.id, kind: r.kind, business: r.business, input: r.input, output: r.output, rating: r.rating, createdAt: toIso(r.created_at) })),
    posts: Number(totals?.posts ?? 0),
    replies: Number(totals?.replies ?? 0),
    businesses: Number(totals?.businesses ?? 0),
  };
}

/** Ajans portföy panosu: her müşterinin son SEO, site sağlığı ve AI görünürlüğü. */
export async function clientsOverview(userId: number) {
  await ensureSchema();
  const clients = await many<any>(`SELECT id, name, domain FROM clients WHERE user_id = $1 ORDER BY id`, [userId]);
  const out = [];
  for (const c of clients) {
    const host = String(c.domain).replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/.*$/, "");
    const like = `%${host}%`;
    const audit = await one<any>(`SELECT score, ai_crawl_score, created_at FROM audit_runs WHERE user_id = $1 AND url LIKE $2 ORDER BY id DESC LIMIT 1`, [userId, like]);
    const crawl = await one<any>(`SELECT summary_json, row_count, created_at FROM import_runs WHERE user_id = $1 AND (filename = $2 OR filename LIKE $3) ORDER BY id DESC LIMIT 1`, [userId, host, `${host} %`]);
    const geo = await many<any>(`SELECT summaries_json, created_at FROM geo_runs WHERE user_id = $1 AND brand_domain LIKE $2 ORDER BY id DESC LIMIT 8`, [userId, like]);
    const vis = geo
      .map((g) => {
        const sums: GeoVisibilitySummary[] = JSON.parse(g.summaries_json || "[]");
        const me = sums.find((s) => String(s.domain).includes(host)) ?? sums[0];
        return me ? { date: toIso(g.created_at), visibility: Math.round(me.visibility * 100) } : null;
      })
      .filter(Boolean)
      .reverse() as { date: string; visibility: number }[];
    const cs = crawl ? JSON.parse(crawl.summary_json) : null;
    out.push({
      id: c.id,
      name: c.name,
      domain: host,
      seoScore: audit ? Number(audit.score) : null,
      axoScore: audit ? Number(audit.ai_crawl_score) : null,
      health: cs?.healthScore ?? null,
      pages: crawl ? Number(crawl.row_count) : null,
      errors: cs?.severity?.error ?? null,
      visibility: vis.length ? vis[vis.length - 1].visibility : null,
      visibilityTrend: vis,
      lastActivity: [audit?.created_at, crawl?.created_at, geo[0]?.created_at].filter(Boolean).map((d: any) => toIso(d)).sort().pop() ?? null,
    });
  }
  return { clients: out };
}

// ---------------- gap runs ----------------




/** Most recent Gap Analysis content briefs for this brand domain — what a Campaign
 * draws its next topic from. Null when Gap Analysis has never been run for it. */
export async function getLatestGapRunBriefs(
  userId: number,
  brandDomain: string
): Promise<{ gapRunId: number; contentBriefs: ContentBrief[] } | null> {
  await ensureSchema();
  const row = await one<any>(
    `SELECT id, content_briefs_json FROM gap_runs WHERE user_id = $1 AND brand_domain = $2 ORDER BY id DESC LIMIT 1`,
    [userId, brandDomain]
  );
  if (!row) return null;
  return { gapRunId: row.id, contentBriefs: JSON.parse(row.content_briefs_json || "[]") };
}

// ---------------- monitored pages ----------------

export interface MonitoredPage {
  id: number;
  userId: number;
  url: string;
  label: string | null;
  slackWebhook: string | null;
  /** Hangi projenin izleme listesinde (başka sitenin sayfası da olabilir: AI'ın kaynak gösterdiği rakip sayfası). */
  projectDomain: string | null;
  createdAt: string;
}

function rowToMonitoredPage(row: any): MonitoredPage {
  return {
    id: row.id,
    userId: row.user_id,
    url: row.url,
    label: row.label,
    slackWebhook: row.slack_webhook,
    projectDomain: row.project_domain ?? null,
    createdAt: toIso(row.created_at),
  };
}

export async function addMonitoredPage(userId: number, url: string, label?: string, slackWebhook?: string, projectDomain?: string | null): Promise<MonitoredPage> {
  await ensureSchema();
  const row = await one<any>(
    `INSERT INTO monitored_pages (user_id, url, label, slack_webhook, project_domain) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id, url) DO UPDATE SET label = excluded.label, slack_webhook = excluded.slack_webhook, project_domain = COALESCE(excluded.project_domain, monitored_pages.project_domain)
     RETURNING *`,
    [userId, url, label ?? null, slackWebhook ?? null, projectDomain ?? null]
  );
  return rowToMonitoredPage(row);
}

/** Yoksa izlemeye ekler; varsa dokunmaz (kullanıcının etiketi/Slack adresi silinmesin). Yeni projede ana sayfa için. */
export async function ensureMonitoredPage(userId: number, url: string, label: string): Promise<void> {
  await ensureSchema();
  await exec(`INSERT INTO monitored_pages (user_id, url, label) VALUES ($1, $2, $3) ON CONFLICT (user_id, url) DO NOTHING`, [userId, url, label]);
}

export async function listMonitoredPages(userId: number): Promise<MonitoredPage[]> {
  await ensureSchema();
  const rows = await many<any>(`SELECT * FROM monitored_pages WHERE user_id = $1 ORDER BY id DESC`, [userId]);
  return rows.map(rowToMonitoredPage);
}

/** Cron-only: every monitored page across every user. Never expose this to a per-user API response. */
export async function listAllMonitoredPages(): Promise<MonitoredPage[]> {
  await ensureSchema();
  const rows = await many<any>(`SELECT * FROM monitored_pages ORDER BY id DESC`);
  return rows.map(rowToMonitoredPage);
}

export async function removeMonitoredPage(userId: number, id: number): Promise<void> {
  await ensureSchema();
  const owned = await one<any>(`SELECT id FROM monitored_pages WHERE id = $1 AND user_id = $2`, [id, userId]);
  if (!owned) return;
  await exec(`DELETE FROM alerts WHERE monitored_page_id = $1`, [id]);
  await exec(`DELETE FROM monitor_checks WHERE monitored_page_id = $1`, [id]);
  await exec(`DELETE FROM monitored_pages WHERE id = $1`, [id]);
}

export interface MonitorCheck {
  id: number;
  monitoredPageId: number;
  score: number;
  aiCrawlScore: number;
  blockedBots: string[];
  createdAt: string;
  /** Sayfanın anlık görüntüsü ve bir önceki kontrole göre değişiklikler (eski kayıtlarda yok). */
  snapshot?: PageSnap | null;
  changes?: PageChange[];
}

function rowToMonitorCheck(row: any): MonitorCheck {
  return {
    id: row.id,
    monitoredPageId: row.monitored_page_id,
    score: row.score,
    aiCrawlScore: row.ai_crawl_score,
    blockedBots: JSON.parse(row.blocked_bots_json),
    createdAt: toIso(row.created_at),
    snapshot: row.snapshot_json ? JSON.parse(row.snapshot_json) : null,
    changes: row.changes_json ? JSON.parse(row.changes_json) : [],
  };
}

export async function getLatestMonitorCheck(pageId: number): Promise<MonitorCheck | null> {
  await ensureSchema();
  const row = await one<any>(
    `SELECT * FROM monitor_checks WHERE monitored_page_id = $1 ORDER BY id DESC LIMIT 1`,
    [pageId]
  );
  return row ? rowToMonitorCheck(row) : null;
}

export async function saveMonitorCheck(pageId: number, score: number, aiCrawlScore: number, blockedBots: string[], snapshot?: PageSnap, changes?: PageChange[]): Promise<void> {
  await ensureSchema();
  await exec(
    `INSERT INTO monitor_checks (monitored_page_id, score, ai_crawl_score, blocked_bots_json, snapshot_json, changes_json) VALUES ($1, $2, $3, $4, $5, $6)`,
    [pageId, score, aiCrawlScore, JSON.stringify(blockedBots), snapshot ? JSON.stringify(snapshot) : null, changes ? JSON.stringify(changes) : null]
  );
}

/**
 * Chronological (oldest→newest) score history for one monitored page, for the trend
 * chart on /monitor — this is the "post-publish monitoring over time" view that's the
 * whole point of AXO monitoring, not just a snapshot of the latest check.
 * Ownership-checked: returns [] for a pageId the calling user doesn't own instead of
 * throwing, same defensive style as removeMonitoredPage.
 */
export async function getMonitorCheckHistory(userId: number, pageId: number, limit = 60): Promise<MonitorCheck[]> {
  await ensureSchema();
  const owned = await one<any>(`SELECT id FROM monitored_pages WHERE id = $1 AND user_id = $2`, [pageId, userId]);
  if (!owned) return [];
  const rows = await many<any>(
    `SELECT * FROM (
       SELECT * FROM monitor_checks WHERE monitored_page_id = $1 ORDER BY id DESC LIMIT $2
     ) AS recent ORDER BY id ASC`,
    [pageId, limit]
  );
  return rows.map(rowToMonitorCheck);
}

export interface Alert {
  id: number;
  monitoredPageId: number;
  message: string;
  acknowledged: boolean;
  createdAt: string;
}

export async function createAlert(pageId: number, message: string): Promise<void> {
  await ensureSchema();
  await exec(`INSERT INTO alerts (monitored_page_id, message) VALUES ($1, $2)`, [pageId, message]);
}

export async function listAlerts(userId: number, includeAcknowledged = false): Promise<(Alert & { url: string; projectDomain: string | null })[]> {
  await ensureSchema();
  const sql = includeAcknowledged
    ? `SELECT alerts.*, monitored_pages.url as page_url, monitored_pages.project_domain FROM alerts
       JOIN monitored_pages ON monitored_pages.id = alerts.monitored_page_id
       WHERE monitored_pages.user_id = $1 ORDER BY alerts.id DESC`
    : `SELECT alerts.*, monitored_pages.url as page_url, monitored_pages.project_domain FROM alerts
       JOIN monitored_pages ON monitored_pages.id = alerts.monitored_page_id
       WHERE monitored_pages.user_id = $1 AND acknowledged = 0 ORDER BY alerts.id DESC`;
  const rows = await many<any>(sql, [userId]);
  return rows.map((row) => ({
    id: row.id,
    monitoredPageId: row.monitored_page_id,
    message: row.message,
    acknowledged: !!row.acknowledged,
    createdAt: toIso(row.created_at),
    url: row.page_url,
    projectDomain: row.project_domain ?? null,
  }));
}

export async function acknowledgeAlert(userId: number, id: number): Promise<void> {
  await ensureSchema();
  await exec(
    `UPDATE alerts SET acknowledged = 1
     WHERE id = $1 AND monitored_page_id IN (SELECT id FROM monitored_pages WHERE user_id = $2)`,
    [id, userId]
  );
}

// ---------------- clients ----------------

export interface Client {
  id: number;
  userId: number;
  name: string;
  domain: string;
  competitors: { name: string; domain: string }[];
  /** Markanın alt markaları / ürün adları (Purina → Pro Plan, Felix…): AI cevabında geçerse marka anılmış sayılır. */
  aliases: string[];
  notes: string | null;
  createdAt: string;
}

function rowToClient(row: any): Client {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    domain: row.domain,
    competitors: JSON.parse(row.competitors_json),
    aliases: row.aliases_json ? JSON.parse(row.aliases_json) : [],
    notes: row.notes,
    createdAt: toIso(row.created_at),
  };
}

export async function createClient(userId: number, params: {
  name: string;
  domain: string;
  competitors: { name: string; domain: string }[];
  notes?: string;
}): Promise<Client> {
  await ensureSchema();
  const row = await one<any>(
    `INSERT INTO clients (user_id, name, domain, competitors_json, notes) VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [userId, params.name, params.domain, JSON.stringify(params.competitors), params.notes ?? null]
  );
  return rowToClient(row);
}

export async function listClients(userId: number): Promise<Client[]> {
  await ensureSchema();
  const rows = await many<any>(`SELECT * FROM clients WHERE user_id = $1 ORDER BY id DESC`, [userId]);
  return rows.map(rowToClient);
}

export async function getClient(userId: number, id: number): Promise<Client | null> {
  await ensureSchema();
  const row = await one<any>(`SELECT * FROM clients WHERE id = $1 AND user_id = $2`, [id, userId]);
  return row ? rowToClient(row) : null;
}

export async function deleteClient(userId: number, id: number): Promise<void> {
  await ensureSchema();
  await exec(`DELETE FROM clients WHERE id = $1 AND user_id = $2`, [id, userId]);
}

// ---------------- bulk (Screaming Frog) import runs ----------------

export interface ImportRunSummary {
  id: number;
  filename: string;
  rowCount: number;
  summary: BulkImportResult["summary"];
  createdAt: string;
}

function rowToImportRunSummary(row: any): ImportRunSummary {
  return {
    id: row.id,
    filename: row.filename,
    rowCount: row.row_count,
    summary: JSON.parse(row.summary_json),
    createdAt: toIso(row.created_at),
  };
}

export async function saveImportRun(userId: number, result: BulkImportResult): Promise<number> {
  await ensureSchema();
  const row = await one<any>(
    `INSERT INTO import_runs (user_id, filename, row_count, summary_json, result_json) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [userId, result.filename, result.summary.totalRows, JSON.stringify(result.summary), JSON.stringify(result)]
  );
  return Number(row.id);
}

/** Site taramasının durumu: sunucu yeniden başlasa ya da başka sunucu cevap verse de ilerleme ve sonuç görünür. */
export interface CrawlJobState {
  startedAt: number;
  url: string;
  maxPages: number;
  done: number;
  status: "running" | "done" | "error";
  runId?: number | null;
  error?: string | null;
}

export async function saveCrawlJob(userId: number, j: CrawlJobState): Promise<void> {
  await ensureSchema();
  await exec(
    `INSERT INTO crawl_jobs (user_id, started_at, url, max_pages, done, status, run_id, error, heartbeat_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, now())
      ON CONFLICT (user_id) DO UPDATE SET started_at = $2, url = $3, max_pages = $4, done = $5, status = $6, run_id = $7, error = $8, heartbeat_at = now()`,
    [userId, j.startedAt, j.url, j.maxPages, j.done, j.status, j.runId ?? null, j.error ?? null]
  );
}

/** Son tarama ve son canlılık sinyalinden bu yana geçen süre (ms). */
export async function getCrawlJob(userId: number): Promise<(CrawlJobState & { heartbeatAgeMs: number }) | null> {
  await ensureSchema();
  const r = await one<any>(`SELECT *, extract(epoch FROM now() - heartbeat_at) * 1000 AS age FROM crawl_jobs WHERE user_id = $1`, [userId]);
  if (!r) return null;
  return { startedAt: Number(r.started_at), url: r.url, maxPages: r.max_pages, done: r.done, status: r.status, runId: r.run_id, error: r.error, heartbeatAgeMs: Number(r.age) };
}

export async function listImportRuns(userId: number, limit = 20): Promise<ImportRunSummary[]> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT id, filename, row_count, summary_json, created_at FROM import_runs WHERE user_id = $1 ORDER BY id DESC LIMIT $2`,
    [userId, limit]
  );
  return rows.map(rowToImportRunSummary);
}

/** Ownership-checked — returns null instead of another user's import data. */
export async function getImportRun(userId: number, id: number): Promise<BulkImportResult | null> {
  await ensureSchema();
  const row = await one<any>(`SELECT result_json FROM import_runs WHERE id = $1 AND user_id = $2`, [id, userId]);
  return row ? JSON.parse(row.result_json) : null;
}

// ---------------- CMS connections (WordPress) ----------------
//
// auth_secret is encrypted at rest when SECRETS_KEY is set (lib/secret-box.ts; old rows are sealed once) — for
// WordPress it's a scoped, individually-revocable "Application Password" (not the user's
// real WP login); for Shopify it's a Custom App Admin API access token, also scoped and
// revocable from the merchant's own Shopify admin. Same risk class as the webhook URLs
// already stored this way. list/getMasked never return the raw value to the client —
// only the publish flow (server-side only) reads it in full.

function maskSecret(secret: string): string {
  if (secret.length <= 4) return "••••";
  return `••••${secret.slice(-4)}`;
}

function rowToCmsConnection(row: any): CmsConnection {
  return {
    id: row.id,
    platform: row.platform,
    label: row.label,
    siteUrl: row.site_url,
    authIdentifier: row.auth_identifier,
    authSecretMasked: maskSecret(openSecret(row.auth_secret)),
    createdAt: toIso(row.created_at),
  };
}

export async function createCmsConnection(userId: number, params: {
  platform: CmsPlatform;
  label: string;
  siteUrl: string;
  authIdentifier: string;
  authSecret: string;
}): Promise<CmsConnection> {
  await ensureSchema();
  const row = await one<any>(
    `INSERT INTO cms_connections (user_id, platform, label, site_url, auth_identifier, auth_secret) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [userId, params.platform, params.label, params.siteUrl, params.authIdentifier, sealSecret(params.authSecret)]
  );
  return rowToCmsConnection(row);
}

export async function listCmsConnections(userId: number): Promise<CmsConnection[]> {
  await ensureSchema();
  const rows = await many<any>(`SELECT * FROM cms_connections WHERE user_id = $1 ORDER BY id DESC`, [userId]);
  return rows.map(rowToCmsConnection);
}

/** Server-side only (publish flow) — includes the raw secret. Never send this to the client. */
export interface CmsConnectionSecret {
  id: number;
  platform: CmsPlatform;
  siteUrl: string;
  authIdentifier: string;
  authSecret: string;
}

export async function getCmsConnectionSecret(userId: number, id: number): Promise<CmsConnectionSecret | null> {
  await ensureSchema();
  const row = await one<any>(`SELECT * FROM cms_connections WHERE id = $1 AND user_id = $2`, [id, userId]);
  if (!row) return null;
  return { id: row.id, platform: row.platform, siteUrl: row.site_url, authIdentifier: row.auth_identifier, authSecret: openSecret(row.auth_secret) };
}

export async function deleteCmsConnection(userId: number, id: number): Promise<void> {
  await ensureSchema();
  await exec(`DELETE FROM cms_connections WHERE id = $1 AND user_id = $2`, [id, userId]);
}

// ---------------- content drafts (generated articles) ----------------

/** pg DATE sütunu yerel saatle Date döner; gün kaymasın diye yerel bileşenlerden YYYY-MM-DD üretir. */
function dateOnly(v: unknown): string {
  if (v instanceof Date) return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, "0")}-${String(v.getDate()).padStart(2, "0")}`;
  return String(v).slice(0, 10);
}

function rowToContentDraft(row: any): ContentDraft {
  return {
    id: row.id,
    sourceUrl: row.source_url,
    article: JSON.parse(row.article_json),
    status: row.status,
    publishedPostUrl: row.published_post_url,
    publishedEditUrl: row.published_edit_url,
    createdAt: toIso(row.created_at),
    site: row.site ?? null,
    publishState: row.publish_state ?? (row.status === "published-to-wp" ? "remote-draft" : null),
    scheduledAt: row.scheduled_at ? toIso(row.scheduled_at) : null,
    publishError: row.publish_error ?? null,
    campaignId: row.campaign_id ?? null,
    publishedAt: row.published_at ? toIso(row.published_at) : null,
    approvedAt: row.approved_at ? toIso(row.approved_at) : null,
    plannedFor: row.planned_for ? dateOnly(row.planned_for) : null,
  };
}

const draftSite = (s: string | null | undefined) => {
  const v = String(s ?? "").trim().toLowerCase().replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/.*$/, "");
  return v.includes(".") ? v : null;
};

/** site verilmezse ve sourceUrl bir adresse onun alan adı kullanılır. */
export async function saveContentDraft(userId: number, sourceUrl: string, article: GeneratedArticle, campaignId?: number | null, site?: string | null): Promise<ContentDraft> {
  await ensureSchema();
  const s = draftSite(site) ?? (/^https?:\/\//i.test(sourceUrl) ? draftSite(sourceUrl) : null);
  const row = await one<any>(
    `INSERT INTO content_drafts (user_id, source_url, article_json, campaign_id, site) VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [userId, sourceUrl, JSON.stringify(article), campaignId ?? null, s]
  );
  return rowToContentDraft(row);
}

export async function listContentDrafts(userId: number, limit = 30): Promise<ContentDraft[]> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT * FROM content_drafts WHERE user_id = $1 ORDER BY id DESC LIMIT $2`,
    [userId, limit]
  );
  return rows.map(rowToContentDraft);
}

export async function getContentDraft(userId: number, id: number): Promise<ContentDraft | null> {
  await ensureSchema();
  const row = await one<any>(`SELECT * FROM content_drafts WHERE id = $1 AND user_id = $2`, [id, userId]);
  return row ? rowToContentDraft(row) : null;
}

/** Marka bilgi bankası — AI yazarken "kesin doğru" kabul edilen marka bilgileri. */
export async function getBrandKnowledge(userId: number): Promise<{ content: string; updatedAt: string | null }> {
  await ensureSchema();
  const row = await one<any>(`SELECT content, updated_at FROM brand_knowledge WHERE user_id = $1`, [userId]);
  return { content: row?.content ?? "", updatedAt: row ? toIso(row.updated_at) : null };
}

export async function saveBrandKnowledge(userId: number, content: string): Promise<void> {
  await ensureSchema();
  await exec(
    `INSERT INTO brand_knowledge (user_id, content, updated_at) VALUES ($1, $2, now())
     ON CONFLICT (user_id) DO UPDATE SET content = EXCLUDED.content, updated_at = now()`,
    [userId, content]
  );
}

/** Onay kuyruğu: taslağı onayla / onayı geri al, planlanan günü ayarla (sahiplik kontrollü). */
export async function reviewContentDraft(
  userId: number,
  id: number,
  params: { approved?: boolean; plannedFor?: string | null }
): Promise<ContentDraft | null> {
  await ensureSchema();
  const sets: string[] = [];
  const vals: unknown[] = [id, userId];
  if (params.approved !== undefined) sets.push(params.approved ? "approved_at = COALESCE(approved_at, now())" : "approved_at = NULL");
  if (params.plannedFor !== undefined) {
    vals.push(params.plannedFor);
    sets.push(`planned_for = $${vals.length}::date`);
  }
  if (!sets.length) return getContentDraft(userId, id);
  const row = await one<any>(`UPDATE content_drafts SET ${sets.join(", ")} WHERE id = $1 AND user_id = $2 RETURNING *`, vals);
  return row ? rowToContentDraft(row) : null;
}

/** Taslağı kalıcı siler (Onay kuyruğunda "Reddet"). Sitedeki yazıya dokunmaz. Autoblog taslağıysa konusu reddedilenlere yazılır, tekrar üretilmez. */
export async function deleteContentDraft(userId: number, id: number): Promise<boolean> {
  await ensureSchema();
  const row = await one<any>(`DELETE FROM content_drafts WHERE id = $1 AND user_id = $2 RETURNING id, source_url, campaign_id`, [id, userId]);
  if (row?.campaign_id != null) {
    await exec(`INSERT INTO content_rejections (user_id, source_url) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [userId, row.source_url]);
  }
  return !!row;
}

/** Sitesi boş (eski) bir yazıyı bir projeye bağlar; zaten sitesi varsa dokunmaz. */
export async function claimDraftSite(userId: number, id: number, site: string): Promise<void> {
  const s = draftSite(site);
  if (!s) return;
  await ensureSchema();
  await one(`UPDATE content_drafts SET site = $1 WHERE id = $2 AND user_id = $3 AND site IS NULL RETURNING id`, [s, id, userId]);
}

export async function updateContentDraftArticle(userId: number, id: number, article: GeneratedArticle): Promise<ContentDraft | null> {
  await ensureSchema();
  const row = await one<any>(
    `UPDATE content_drafts SET article_json = $1 WHERE id = $2 AND user_id = $3 RETURNING *`,
    [JSON.stringify(article), id, userId]
  );
  return row ? rowToContentDraft(row) : null;
}

/** Bir alan adı için en son Site Taraması'nın sayfaları (editörde iç link önerisi için). */
export async function getLatestCrawlPages(userId: number, host: string): Promise<{ url: string; title: string | null; h1: string | null }[]> {
  await ensureSchema();
  const row = await one<any>(
    `SELECT result_json FROM import_runs WHERE user_id = $1 AND (filename = $2 OR filename LIKE $3) ORDER BY id DESC LIMIT 1`,
    [userId, host, `${host} %`]
  );
  if (!row) return [];
  const r = JSON.parse(row.result_json);
  return (r.rows ?? [])
    .filter((x: any) => x.statusCode >= 200 && x.statusCode < 300 && x.indexable !== false)
    .map((x: any) => ({ url: x.url, title: x.title ?? null, h1: x.h1 ?? null }));
}

/** Ownership-checked — only marks the draft published if the calling user actually owns it. */
/** Onaylı, takvim günü bugün ya da dün olan (İstanbul saatiyle; eski birikmiş yazılar bir anda siteye yığılmasın), siteye hiç gönderilmemiş yazılar. Hata almış olan tekrar denenmez (publish_state dolu). Autoblog yazıları kampanyanın işi. */
export async function listDueApprovedDrafts(limit = 20): Promise<{ userId: number; draft: ContentDraft }[]> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT * FROM content_drafts WHERE approved_at IS NOT NULL AND planned_for BETWEEN (now() AT TIME ZONE 'Europe/Istanbul')::date - 1 AND (now() AT TIME ZONE 'Europe/Istanbul')::date
       AND published_post_url IS NULL AND publish_state IS NULL AND campaign_id IS NULL AND site IS NOT NULL ORDER BY planned_for, id LIMIT $1`,
    [limit],
  );
  return rows.map((r) => ({ userId: r.user_id, draft: rowToContentDraft(r) }));
}

export async function markDraftPublished(
  userId: number,
  id: number,
  params: { connectionId: number; postUrl: string; editUrl: string; state?: "remote-draft" | "scheduled" | "published"; scheduledAt?: string | null }
): Promise<void> {
  await ensureSchema();
  await exec(
    `UPDATE content_drafts SET status = 'published-to-wp', published_connection_id = $1, published_post_url = $2, published_edit_url = $3, published_at = now(),
            publish_state = $6, scheduled_at = $7, publish_error = NULL
     WHERE id = $4 AND user_id = $5`,
    [params.connectionId, params.postUrl, params.editUrl, id, userId, params.state ?? "remote-draft", params.scheduledAt ?? null]
  );
}

/** Siteye gönderim başarısız olduysa hatayı yazıya not eder (Tüm Yazılar'da "Hata" olarak görünür). */
export async function markDraftPublishError(userId: number, id: number, message: string): Promise<void> {
  await ensureSchema();
  await exec(`UPDATE content_drafts SET publish_state = 'error', publish_error = $1 WHERE id = $2 AND user_id = $3`, [message.slice(0, 500), id, userId]);
}

// ---------------- dashboard overview ----------------

export interface DashboardSummary {
  activeServices: { monitoredPages: number; cmsConnections: number; clients: number };
  totals: {
    auditRuns: number;
    geoRuns: number;
    gapRuns: number;
    importRuns: number;
    contentDrafts: number;
    contentPublished: number;
  };
  thisMonth: { auditRuns: number; geoRuns: number; contentGenerated: number; contentPublished: number };
  activeAlerts: number;
  /** Last 14 days, zero-filled — mirrors the "Generated vs Published" trend line pattern. */
  activity: { date: string; generated: number; published: number }[];
}

function countOf(row: { count?: string } | null): number {
  return Number(row?.count ?? 0);
}

/**
 * One aggregate read for the Overview page — every number here is a real COUNT(*)
 * against this user's own rows, nothing estimated or simulated (unlike audit/GEO
 * runs, there's no "demo mode" concept for a dashboard: it's just what's actually in
 * the database, which for a brand-new account is honestly all zeroes).
 */
export async function getDashboardSummary(userId: number): Promise<DashboardSummary> {
  await ensureSchema();

  const [
    monitoredPages,
    cmsConnections,
    clients,
    auditRuns,
    geoRuns,
    gapRuns,
    importRuns,
    contentDrafts,
    contentPublished,
    auditRunsMonth,
    geoRunsMonth,
    contentGeneratedMonth,
    contentPublishedMonth,
    activeAlerts,
    activity,
  ] = await Promise.all([
    one<{ count: string }>(`SELECT COUNT(*) FROM monitored_pages WHERE user_id = $1`, [userId]),
    one<{ count: string }>(`SELECT COUNT(*) FROM cms_connections WHERE user_id = $1`, [userId]),
    one<{ count: string }>(`SELECT COUNT(*) FROM clients WHERE user_id = $1`, [userId]),
    one<{ count: string }>(`SELECT COUNT(*) FROM audit_runs WHERE user_id = $1`, [userId]),
    one<{ count: string }>(`SELECT COUNT(*) FROM geo_runs WHERE user_id = $1`, [userId]),
    one<{ count: string }>(`SELECT COUNT(*) FROM gap_runs WHERE user_id = $1`, [userId]),
    one<{ count: string }>(`SELECT COUNT(*) FROM import_runs WHERE user_id = $1`, [userId]),
    one<{ count: string }>(`SELECT COUNT(*) FROM content_drafts WHERE user_id = $1`, [userId]),
    one<{ count: string }>(`SELECT COUNT(*) FROM content_drafts WHERE user_id = $1 AND status <> 'draft'`, [userId]),
    one<{ count: string }>(
      `SELECT COUNT(*) FROM audit_runs WHERE user_id = $1 AND created_at >= date_trunc('month', now())`,
      [userId]
    ),
    one<{ count: string }>(
      `SELECT COUNT(*) FROM geo_runs WHERE user_id = $1 AND created_at >= date_trunc('month', now())`,
      [userId]
    ),
    one<{ count: string }>(
      `SELECT COUNT(*) FROM content_drafts WHERE user_id = $1 AND created_at >= date_trunc('month', now())`,
      [userId]
    ),
    one<{ count: string }>(
      `SELECT COUNT(*) FROM content_drafts WHERE user_id = $1 AND published_at >= date_trunc('month', now())`,
      [userId]
    ),
    one<{ count: string }>(
      `SELECT COUNT(*) FROM alerts a JOIN monitored_pages mp ON mp.id = a.monitored_page_id WHERE mp.user_id = $1 AND a.acknowledged = 0`,
      [userId]
    ),
    many<{ date: string; generated: string; published: string }>(
      `WITH days AS (
         SELECT generate_series(current_date - interval '13 days', current_date, interval '1 day')::date AS day
       )
       SELECT
         to_char(days.day, 'YYYY-MM-DD') AS date,
         COUNT(DISTINCT CASE WHEN cd.created_at::date = days.day THEN cd.id END) AS generated,
         COUNT(DISTINCT CASE WHEN cd.published_at::date = days.day THEN cd.id END) AS published
       FROM days
       LEFT JOIN content_drafts cd ON cd.user_id = $1
       GROUP BY days.day
       ORDER BY days.day`,
      [userId]
    ),
  ]);

  return {
    activeServices: {
      monitoredPages: countOf(monitoredPages),
      cmsConnections: countOf(cmsConnections),
      clients: countOf(clients),
    },
    totals: {
      auditRuns: countOf(auditRuns),
      geoRuns: countOf(geoRuns),
      gapRuns: countOf(gapRuns),
      importRuns: countOf(importRuns),
      contentDrafts: countOf(contentDrafts),
      contentPublished: countOf(contentPublished),
    },
    thisMonth: {
      auditRuns: countOf(auditRunsMonth),
      geoRuns: countOf(geoRunsMonth),
      contentGenerated: countOf(contentGeneratedMonth),
      contentPublished: countOf(contentPublishedMonth),
    },
    activeAlerts: countOf(activeAlerts),
    activity: activity.map((r) => ({
      date: r.date,
      generated: Number(r.generated ?? 0),
      published: Number(r.published ?? 0),
    })),
  };
}

// ---------------- usage limits (see lib/plans.ts for the actual limit numbers) ----------------
//
// This is deliberately NOT a billing system — no Stripe, no payment, no plan upgrade
// flow. It's a safety counter so a real (non-demo) LLM call always has a ceiling once
// DEMO_MODE is off and real provider keys are connected. Every user is on 'free' today;
// the period key (calendar month, UTC) means the counter just starts over each month
// with no cleanup job needed — old rows are cheap and harmless to leave behind.

export function currentUsagePeriod(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Hesaba kayıtlı ajans adı (beyaz etiketli rapor ve satış linkleri). */
export async function getAgencyName(userId: number): Promise<string | null> {
  await ensureSchema();
  return (await one<{ agency_name: string | null }>(`SELECT agency_name FROM users WHERE id = $1`, [userId]))?.agency_name ?? null;
}

export async function setAgencyName(userId: number, name: string): Promise<void> {
  await ensureSchema();
  await exec(`UPDATE users SET agency_name = $2 WHERE id = $1`, [userId, name.trim().slice(0, 80) || null]);
}

/** Hesaba kayıtlı ajans logosu ve marka rengi (paylaşım linkleri). Doğrulama çağıranda (lib/share-brand.ts). */
export async function getAgencyBrand(userId: number): Promise<{ logo: string | null; color: string | null }> {
  await ensureSchema();
  const r = await one<any>(`SELECT agency_logo, agency_color FROM users WHERE id = $1`, [userId]);
  return { logo: r?.agency_logo ?? null, color: r?.agency_color ?? null };
}

/** Paylaşım linkine konacak hesap markası: yalnız geçerli logo/renk (eski ya da bozuk değer linki bozmasın). */
export async function shareBrandOf(userId: number): Promise<{ logo: string | null; color: string | null }> {
  const b = await getAgencyBrand(userId).catch(() => ({ logo: null, color: null }));
  return { logo: b.logo && isValidShareLogo(b.logo) ? b.logo : null, color: b.color && shareColorOk(b.color) ? b.color : null };
}

/** Verilen alanı yazar; boş dize alanı temizler, verilmeyen alana dokunulmaz. */
export async function setAgencyBrand(userId: number, b: { logo?: string; color?: string }): Promise<void> {
  await ensureSchema();
  if (b.logo !== undefined) await exec(`UPDATE users SET agency_logo = $2 WHERE id = $1`, [userId, b.logo || null]);
  if (b.color !== undefined) await exec(`UPDATE users SET agency_color = $2 WHERE id = $1`, [userId, b.color || null]);
}

export async function getUserPlan(userId: number): Promise<string> {
  await ensureSchema();
  const row = await one<any>(`SELECT plan, email, created_at FROM users WHERE id = $1`, [userId]);
  // Sahip hesabı (claim linkiyle girilen) kotaya takılmaz; harcamayı API sağlayıcılarındaki kredi sınırlar.
  if (row?.email === "demo@epicsem.local") return "owner";
  // shortcut: sahibin kendi tarayıcısındaki misafir alanı (kayıtlarda id 179) sınırsız; sahip başka tarayıcıda claim linkini kullanır. Hesaba geçilince sil.
  if (userId === 179 && row?.email?.startsWith("guest-")) return "owner";
  // Uygulama sahibi (ADMIN_EMAIL ya da ilk kayıtlı hesap) kendi girişiyle de sınıra takılmaz; misafir alanı asla sahip sayılmaz.
  if (row?.email && !row.email.startsWith("guest-") && (await getAppOwnerId()) === userId) return "owner";
  const plan: string = row?.plan ?? "free";
  // 7 günlük deneme: misafir denemede "guest" kalır (ortak havuz kontrolü buna bakar), kayıtlı hesap "trial"; süre dolunca "expired".
  const t = trialPlan(plan, row?.created_at ?? null);
  if (t === "expired") {
    // Teşhis: yeni misafir alanı yayın sırasında "deneme doldu" aldı; hangi hesap ve hangi tarih olduğu görülsün. shortcut: neden bulununca kaldır.
    if (row?.email?.startsWith("guest-")) console.warn("[plan] misafir expired", { userId, plan, createdAt: row.created_at, rowFound: !!row });
    return "expired";
  }
  if (t === "trial" && plan === "free") return "trial";
  return plan;
}

/** Cron işleri için: deneme süresi dolmuş hesapların otomatik görevleri duraklar, paket alınca kendiliğinden devam eder. Plan okunamazsa görev duraklatılmaz. */
export function skipExpiredUsers() {
  const memo = new Map<number, Promise<boolean>>();
  const active = (id: number) => memo.get(id) ?? (memo.set(id, getUserPlan(id).then((p) => p !== "expired", () => true)), memo.get(id)!);
  return async <T extends { userId: number }>(xs: T[]): Promise<T[]> => {
    const ok = await Promise.all(xs.map((x) => active(x.userId)));
    return xs.filter((_, i) => ok[i]);
  };
}

export async function getUserCreatedAt(userId: number): Promise<Date | null> {
  const row = await one<any>(`SELECT created_at FROM users WHERE id = $1`, [userId]);
  return row?.created_at ? new Date(row.created_at) : null;
}

export async function getUsageCount(userId: number, metric: string, period: string = currentUsagePeriod()): Promise<number> {
  await ensureSchema();
  const row = await one<any>(
    `SELECT count FROM usage_counters WHERE user_id = $1 AND period = $2 AND metric = $3`,
    [userId, period, metric]
  );
  return row?.count ?? 0;
}

export async function incrementUsage(userId: number, metric: string, amount: number, period: string = currentUsagePeriod()): Promise<void> {
  await ensureSchema();
  await exec(
    `INSERT INTO usage_counters (user_id, period, metric, count) VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id, period, metric) DO UPDATE SET count = usage_counters.count + excluded.count, updated_at = now()`,
    [userId, period, metric, amount]
  );
}

/**
 * Atomik ayırma: sayaç + amount <= limit ise ekler ve yeni değeri döndürür, değilse null.
 * Satır kilidi sayesinde aynı anda gelen istekler limiti birlikte aşamaz.
 */
export async function tryIncrementUsage(userId: number, metric: string, amount: number, limit: number, period: string = currentUsagePeriod()): Promise<number | null> {
  await ensureSchema();
  const row = await one<{ count: number }>(
    `INSERT INTO usage_counters (user_id, period, metric, count) SELECT $1::int, $2::text, $3::text, $4::int WHERE $4::int <= $5::int
     ON CONFLICT (user_id, period, metric) DO UPDATE SET count = usage_counters.count + excluded.count, updated_at = now()
     WHERE usage_counters.count + excluded.count <= $5::int
     RETURNING count`,
    [userId, period, metric, amount, limit]
  );
  return row ? row.count : null;
}

// ---------------- campaigns (automatic, grounded content generation) ----------------

export type CampaignFrequency = "daily" | "weekly" | "monthly";
export type CampaignStatus = "active" | "paused";
export type CampaignSource = "gap" | "rss" | "keywords" | "feed";
export type CampaignFormat = "article" | "listicle";

export interface CampaignConfig {
  /** RSS/Atom besleme adresi (ya da beslemesini otomatik bulacağımız site adresi). */
  rssUrl?: string;
  /** Yalnızca başlığında bu kelimelerden biri geçen besleme öğelerini kullan (boşsa hepsi). */
  rssFilter?: string[];
  /** Anahtar kelime kuyruğu — sırayla kullanılır. */
  keywords?: string[];
  /** Kayıtlı besleme (source = "feed"). */
  feedId?: number;
}

export type CampaignMode = "review" | "cms-draft" | "publish";

export interface CampaignOptions {
  /** Yayın modu "review" dışındaysa yazının gönderileceği CMS bağlantısı. */
  connectionId?: number | null;
  /** Bir sonraki çalışmaya eklenecek rastgele gecikme (dakika, 0 = yok). */
  randomMinutes?: number;
  /** Yazı dili, ör. "tr", "en". */
  language?: string;
  /** Kapak görseli: yok, markalı (ücretsiz), AI görseli (ücretli). */
  cover?: "none" | "branded" | "ai";
  /** Başa otomatik içindekiler listesi ekle. */
  toc?: boolean;
  /** "Öne çıkanlar" maddeleri ekle. */
  takeaways?: boolean;
  /** Sitede taslak / tam otomasyon modunda: alıntılanabilirlik puanı bunun altındaysa siteye gönderme (0 = kapalı). */
  minCitability?: number;
  /** Sitenin sayfalarına otomatik iç link (varsayılan açık). */
  internalLinks?: boolean;
  /** Openverse görselleri (ücretsiz) + kaynak açıksa YouTube videosu (varsayılan açık). */
  media?: boolean;
  /** Web aramasıyla doğrulanmış kaynak/istatistik (yazı başına +1 AI sorgusu, varsayılan kapalı). */
  research?: boolean;
  /** Kalite kapısı: puan düşükse bir kez AI ile iyileştir (+1 AI sorgusu, yalnızca gerekirse). */
  quality?: boolean;
}

export interface Campaign {
  id: number;
  userId: number;
  brandName: string;
  brandDomain: string;
  frequency: CampaignFrequency;
  status: CampaignStatus;
  source: CampaignSource;
  config: CampaignConfig;
  postsPerRun: number;
  format: CampaignFormat;
  mode: CampaignMode;
  options: CampaignOptions;
  nextRunAt: string | null;
  lastRunAt: string | null;
  lastRunNote: string | null;
  createdAt: string;
}

function rowToCampaign(row: any): Campaign {
  let config: CampaignConfig = {};
  try {
    config = JSON.parse(row.config_json || "{}");
  } catch {
    config = {};
  }
  return {
    id: row.id,
    userId: row.user_id,
    brandName: row.brand_name,
    brandDomain: row.brand_domain,
    frequency: row.frequency,
    status: row.status,
    source: (row.source ?? "gap") as CampaignSource,
    config,
    postsPerRun: Number(row.posts_per_run ?? 1),
    format: (row.format ?? "article") as CampaignFormat,
    mode: (row.mode ?? "review") as CampaignMode,
    options: safeJson(row.options_json, {}),
    nextRunAt: row.next_run_at ? toIso(row.next_run_at) : null,
    lastRunAt: row.last_run_at ? toIso(row.last_run_at) : null,
    lastRunNote: row.last_run_note,
    createdAt: toIso(row.created_at),
  };
}

export interface CampaignInput {
  brandName: string;
  brandDomain: string;
  frequency: CampaignFrequency;
  source: CampaignSource;
  config: CampaignConfig;
  postsPerRun: number;
  format: CampaignFormat;
  mode: CampaignMode;
  options: CampaignOptions;
}

function safeJson<T>(text: string | null | undefined, fallback: T): T {
  try {
    return text ? (JSON.parse(text) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function createCampaign(userId: number, params: CampaignInput): Promise<Campaign> {
  await ensureSchema();
  const row = await one<any>(
    `INSERT INTO campaigns (user_id, brand_name, brand_domain, frequency, source, config_json, posts_per_run, format, mode, options_json)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
    [userId, params.brandName, params.brandDomain, params.frequency, params.source, JSON.stringify(params.config ?? {}), params.postsPerRun, params.format, params.mode, JSON.stringify(params.options ?? {})]
  );
  return rowToCampaign(row);
}

export async function updateCampaign(userId: number, id: number, params: CampaignInput): Promise<void> {
  await ensureSchema();
  await exec(
    `UPDATE campaigns SET brand_name = $1, brand_domain = $2, frequency = $3, source = $4, config_json = $5, posts_per_run = $6, format = $7,
            mode = $8, options_json = $9, next_run_at = NULL
      WHERE id = $10 AND user_id = $11`,
    [params.brandName, params.brandDomain, params.frequency, params.source, JSON.stringify(params.config ?? {}), params.postsPerRun, params.format, params.mode, JSON.stringify(params.options ?? {}), id, userId]
  );
}

export async function listCampaigns(userId: number): Promise<Campaign[]> {
  await ensureSchema();
  const rows = await many<any>(`SELECT * FROM campaigns WHERE user_id = $1 ORDER BY id DESC`, [userId]);
  return rows.map(rowToCampaign);
}

/** Her kampanyanın ürettiği taslak sayısı ve son taslağı — kampanya kartlarında gösterilir. */
export async function campaignDraftStats(
  userId: number
): Promise<Record<number, { count: number; last: { id: number; title: string; sourceUrl: string; createdAt: string; citability: number | null } | null }>> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT DISTINCT ON (campaign_id) campaign_id, id, source_url, article_json, created_at,
            COUNT(*) OVER (PARTITION BY campaign_id) AS n
       FROM content_drafts WHERE user_id = $1 AND campaign_id IS NOT NULL
      ORDER BY campaign_id, id DESC`,
    [userId]
  );
  const out: Record<number, { count: number; last: { id: number; title: string; sourceUrl: string; createdAt: string; citability: number | null } | null }> = {};
  for (const r of rows) {
    let title = r.source_url;
    let citability: number | null = null;
    try {
      const a = JSON.parse(r.article_json);
      title = a.title || title;
      citability = citabilityOfMarkdown(a.bodyMarkdown ?? "").score;
    } catch {
      /* başlık okunamazsa kaynak adresi göster */
    }
    out[r.campaign_id] = { count: Number(r.n), last: { id: r.id, title, sourceUrl: r.source_url, createdAt: toIso(r.created_at), citability } };
  }
  return out;
}

/** Autoblog anahtar kelime fikirleri — AI kullanmadan, kullanıcının kendi verisinden:
 * son Gap Analysis'teki hedef sorular ve bu domain için kayıtlı GEO promptları. */
export async function campaignKeywordIdeas(userId: number, brandDomain: string): Promise<string[]> {
  await ensureSchema();
  const ideas: string[] = [];
  const gap = await getLatestGapRunBriefs(userId, brandDomain);
  for (const b of gap?.contentBriefs ?? []) for (const q of b.targetQuestions ?? []) ideas.push(q);
  const prompts = await many<{ prompt_text: string }>(
    `SELECT prompt_text FROM saved_prompts WHERE user_id = $1 AND brand_domain = $2 ORDER BY id DESC LIMIT 40`,
    [userId, brandDomain]
  );
  for (const r of prompts) ideas.push(r.prompt_text);
  const seen = new Set<string>();
  return ideas
    .map((x) => x.trim())
    .filter((x) => x && x.length <= 160 && !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase()))
    .slice(0, 30);
}

/** Every active campaign across every user — the cron sweep's input (mirrors
 * listAllMonitoredPages), never scoped by a signed-in session. */
export async function listAllActiveCampaigns(): Promise<Campaign[]> {
  await ensureSchema();
  const rows = await many<any>(`SELECT * FROM campaigns WHERE status = 'active'`);
  return rows.map(rowToCampaign);
}

export async function setCampaignStatus(userId: number, id: number, status: CampaignStatus): Promise<void> {
  await ensureSchema();
  await exec(`UPDATE campaigns SET status = $1 WHERE id = $2 AND user_id = $3`, [status, id, userId]);
}

export async function deleteCampaign(userId: number, id: number): Promise<void> {
  await ensureSchema();
  await exec(`DELETE FROM campaigns WHERE id = $1 AND user_id = $2`, [id, userId]);
}

/**
 * Çalıştırmadan önce autoblog'u atomik olarak "aldım" diye işaretler; başka bir çalışma (çift tık,
 * cron + manuel) aynı anda giremez. Zaman başta yazıldığı için yarıda kalan çalışma (deploy) tekrar
 * aynı yazıları üretmez. cron=true iken güncel next_run_at ile vaktinin gelip gelmediğine de bakar.
 */
export async function claimCampaignRun(id: number, nextRunAt: Date, cron: boolean): Promise<boolean> {
  await ensureSchema();
  const row = await one<{ id: number }>(
    `UPDATE campaigns SET last_run_at = now(), next_run_at = $2
     WHERE id = $1 AND (last_run_at IS NULL OR last_run_at < now() - interval '10 minutes')
       AND (NOT $3::boolean OR next_run_at IS NULL OR next_run_at <= now() + interval '30 minutes')
     RETURNING id`,
    [id, nextRunAt, cron]
  );
  return !!row;
}

/** Autoblog anahtar kelime kuyruğuna ekle (kuyruk bitince otomatik bulunan yeni konular). */
export async function appendCampaignKeywords(id: number, keywords: string[]): Promise<void> {
  await ensureSchema();
  const row = await one<any>(`SELECT config_json FROM campaigns WHERE id = $1`, [id]);
  if (!row) return;
  const cfg = JSON.parse(row.config_json || "{}");
  cfg.keywords = [...(Array.isArray(cfg.keywords) ? cfg.keywords : []), ...keywords].slice(-200);
  await exec(`UPDATE campaigns SET config_json = $1 WHERE id = $2`, [JSON.stringify(cfg), id]);
}

export async function markCampaignRun(id: number, note: string, nextRunAt?: Date | null): Promise<void> {
  await ensureSchema();
  await exec(`UPDATE campaigns SET last_run_at = now(), last_run_note = $1, next_run_at = $2 WHERE id = $3`, [note, nextRunAt ?? null, id]);
}

// ---------------- beslemeler (autoblog konu kaynakları) ----------------

export type FeedKind = "keyword" | "news" | "rss" | "youtube";

export interface FeedConfig {
  // keyword
  siteUrl?: string;
  seeds?: string[];
  competitors?: string[];
  country?: string;
  language?: string;
  // news
  query?: string;
  // rss / youtube
  url?: string;
  filter?: string[];
}

export interface FeedEntry {
  /** content_drafts.source_url ile eşleşen benzersiz anahtar (keyword:… ya da bağlantı). */
  key: string;
  title: string;
  link?: string;
  summary?: string;
  publishedAt?: string | null;
  source?: string;
  addedAt?: string;
}

export interface Feed {
  id: number;
  userId: number;
  kind: FeedKind;
  name: string;
  config: FeedConfig;
  items: FeedEntry[];
  lastError: string | null;
  refreshedAt: string | null;
  createdAt: string;
}

function rowToFeed(row: any): Feed {
  return {
    id: row.id,
    userId: row.user_id,
    kind: row.kind,
    name: row.name,
    config: safeJson(row.config_json, {}),
    items: safeJson(row.items_json, []),
    lastError: row.last_error,
    refreshedAt: row.refreshed_at ? toIso(row.refreshed_at) : null,
    createdAt: toIso(row.created_at),
  };
}

export async function listFeeds(userId: number): Promise<Feed[]> {
  await ensureSchema();
  return (await many<any>(`SELECT * FROM feeds WHERE user_id = $1 ORDER BY id DESC`, [userId])).map(rowToFeed);
}

export async function getFeed(userId: number, id: number): Promise<Feed | null> {
  await ensureSchema();
  const row = await one<any>(`SELECT * FROM feeds WHERE id = $1 AND user_id = $2`, [id, userId]);
  return row ? rowToFeed(row) : null;
}

export async function createFeed(userId: number, p: { kind: FeedKind; name: string; config: FeedConfig }): Promise<Feed> {
  await ensureSchema();
  const row = await one<any>(`INSERT INTO feeds (user_id, kind, name, config_json) VALUES ($1, $2, $3, $4) RETURNING *`, [userId, p.kind, p.name, JSON.stringify(p.config)]);
  return rowToFeed(row);
}

export async function updateFeedConfig(userId: number, id: number, p: { name: string; config: FeedConfig }): Promise<void> {
  await ensureSchema();
  await exec(`UPDATE feeds SET name = $1, config_json = $2 WHERE id = $3 AND user_id = $4`, [p.name, JSON.stringify(p.config), id, userId]);
}

export async function saveFeedItems(id: number, items: FeedEntry[], error: string | null): Promise<void> {
  await ensureSchema();
  if (error) {
    await exec(`UPDATE feeds SET last_error = $1, refreshed_at = now() WHERE id = $2`, [error, id]);
  } else {
    await exec(`UPDATE feeds SET items_json = $1, last_error = NULL, refreshed_at = now() WHERE id = $2`, [JSON.stringify(items), id]);
  }
}

export async function deleteFeed(userId: number, id: number): Promise<void> {
  await ensureSchema();
  await exec(`DELETE FROM feeds WHERE id = $1 AND user_id = $2`, [id, userId]);
}

// ---------------- taslak kapak görselleri ----------------

export async function saveDraftCover(userId: number, draftId: number, kind: string, mime: string, data: Buffer): Promise<string> {
  await ensureSchema();
  const token = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  await exec(
    `INSERT INTO draft_covers (draft_id, user_id, kind, mime, data, token) VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (draft_id) DO UPDATE SET kind = EXCLUDED.kind, mime = EXCLUDED.mime, data = EXCLUDED.data, token = EXCLUDED.token, created_at = now()`,
    [draftId, userId, kind, mime, data, token]
  );
  return token;
}

export async function getDraftCover(draftId: number): Promise<{ userId: number; kind: string; mime: string; data: Buffer; token: string } | null> {
  await ensureSchema();
  const row = await one<any>(`SELECT * FROM draft_covers WHERE draft_id = $1`, [draftId]);
  return row ? { userId: row.user_id, kind: row.kind, mime: row.mime, data: row.data, token: row.token } : null;
}

/** Every URL this user has ever generated a content draft for — a campaign skips
 * these when picking its next topic, whether the draft came from a manual "Generate
 * article" click or an earlier campaign run. */
export async function listUsedContentUrls(userId: number): Promise<Set<string>> {
  await ensureSchema();
  const rows = await many<{ source_url: string }>(
    `SELECT source_url FROM content_drafts WHERE user_id = $1 UNION SELECT source_url FROM content_rejections WHERE user_id = $1`,
    [userId]
  );
  return new Set(rows.map((r) => r.source_url));
}

// ---------------- saved prompts (persistent per-brand GEO prompt library) ----------------

export interface SavedPrompt {
  id: number;
  userId: number;
  brandName: string;
  brandDomain: string;
  competitors: { name: string; domain: string }[];
  promptText: string;
  topic: string;
  branded: boolean;
  lastVisibility: number | null; // 0-100, % of the engines it was last tested against that mentioned the brand
  lastSentiment: number | null; // 0-100, averaged across engines where sentiment could be scored
  lastMentioned: boolean | null;
  lastRunAt: string | null;
  createdAt: string;
}

function rowToSavedPrompt(row: any): SavedPrompt {
  return {
    id: row.id,
    userId: row.user_id,
    brandName: row.brand_name,
    brandDomain: row.brand_domain,
    competitors: JSON.parse(row.competitors_json),
    promptText: row.prompt_text,
    topic: row.topic,
    branded: row.branded === 1,
    lastVisibility: row.last_visibility,
    lastSentiment: row.last_sentiment,
    lastMentioned: row.last_mentioned == null ? null : row.last_mentioned === 1,
    lastRunAt: row.last_run_at ? toIso(row.last_run_at) : null,
    createdAt: toIso(row.created_at),
  };
}

export async function createSavedPrompts(
  userId: number,
  params: {
    brandName: string;
    brandDomain: string;
    competitors: { name: string; domain: string }[];
    prompts: { text: string; topic: string; branded: boolean }[];
  }
): Promise<SavedPrompt[]> {
  await ensureSchema();
  const competitorsJson = JSON.stringify(params.competitors);
  const rows = await Promise.all(
    params.prompts.map((p) =>
      one<any>(
        `INSERT INTO saved_prompts (user_id, brand_name, brand_domain, competitors_json, prompt_text, topic, branded)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [userId, params.brandName, params.brandDomain, competitorsJson, p.text, p.topic, p.branded ? 1 : 0]
      )
    )
  );
  return rows.map(rowToSavedPrompt);
}

export async function listSavedPrompts(userId: number, brandDomain: string): Promise<SavedPrompt[]> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT * FROM saved_prompts WHERE user_id = $1 AND brand_domain = $2 ORDER BY id DESC`,
    [userId, brandDomain]
  );
  return rows.map(rowToSavedPrompt);
}

export async function getSavedPrompt(userId: number, id: number): Promise<SavedPrompt | null> {
  await ensureSchema();
  const row = await one<any>(`SELECT * FROM saved_prompts WHERE id = $1 AND user_id = $2`, [id, userId]);
  return row ? rowToSavedPrompt(row) : null;
}

export async function deleteSavedPrompt(userId: number, id: number): Promise<void> {
  await ensureSchema();
  await exec(`DELETE FROM saved_prompts WHERE id = $1 AND user_id = $2`, [id, userId]);
}

export async function updateSavedPromptResult(
  userId: number,
  id: number,
  result: { visibility: number; sentiment: number | null; mentioned: boolean }
): Promise<SavedPrompt | null> {
  await ensureSchema();
  const row = await one<any>(
    `UPDATE saved_prompts SET last_visibility = $1, last_sentiment = $2, last_mentioned = $3, last_run_at = now()
     WHERE id = $4 AND user_id = $5 RETURNING *`,
    [result.visibility, result.sentiment, result.mentioned ? 1 : 0, id, userId]
  );
  return row ? rowToSavedPrompt(row) : null;
}

// ---------------- content hub (grounded content-input queue) ----------------

export type ContentInputType = "seo-gap" | "listicle" | "news" | "comparison" | "alternatives";
export type ContentInputStatus = "queued" | "drafted" | "failed";

export interface ContentInput {
  id: number;
  userId: number;
  brandName: string;
  brandDomain: string;
  type: ContentInputType;
  topic: string;
  label: string;
  brief: ContentBrief | null;
  language: string;
  status: ContentInputStatus;
  draftId: number | null;
  error: string | null;
  createdAt: string;
}

function rowToContentInput(row: any): ContentInput {
  return {
    id: row.id,
    userId: row.user_id,
    brandName: row.brand_name,
    brandDomain: row.brand_domain,
    type: row.type,
    topic: row.topic,
    label: row.label,
    brief: row.brief_json ? JSON.parse(row.brief_json) : null,
    language: row.language,
    status: row.status,
    draftId: row.draft_id,
    error: row.error,
    createdAt: toIso(row.created_at),
  };
}

export async function createContentInput(
  userId: number,
  params: {
    brandName: string;
    brandDomain: string;
    type: ContentInputType;
    topic: string;
    label: string;
    brief?: ContentBrief;
    language?: string;
  }
): Promise<ContentInput> {
  await ensureSchema();
  const row = await one<any>(
    `INSERT INTO content_inputs (user_id, brand_name, brand_domain, type, topic, label, brief_json, language)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
    [
      userId,
      params.brandName,
      params.brandDomain,
      params.type,
      params.topic,
      params.label,
      params.brief ? JSON.stringify(params.brief) : null,
      params.language ?? "tr",
    ]
  );
  return rowToContentInput(row);
}

export async function listContentInputs(userId: number, brandDomain: string): Promise<ContentInput[]> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT * FROM content_inputs WHERE user_id = $1 AND brand_domain = $2 ORDER BY id DESC`,
    [userId, brandDomain]
  );
  return rows.map(rowToContentInput);
}

export async function getContentInput(userId: number, id: number): Promise<ContentInput | null> {
  await ensureSchema();
  const row = await one<any>(`SELECT * FROM content_inputs WHERE id = $1 AND user_id = $2`, [id, userId]);
  return row ? rowToContentInput(row) : null;
}

export async function deleteContentInput(userId: number, id: number): Promise<void> {
  await ensureSchema();
  await exec(`DELETE FROM content_inputs WHERE id = $1 AND user_id = $2`, [id, userId]);
}

export async function markContentInputDrafted(userId: number, id: number, draftId: number): Promise<void> {
  await ensureSchema();
  await exec(
    `UPDATE content_inputs SET status = 'drafted', draft_id = $1, error = NULL WHERE id = $2 AND user_id = $3`,
    [draftId, id, userId]
  );
}

export async function markContentInputFailed(userId: number, id: number, error: string): Promise<void> {
  await ensureSchema();
  await exec(`UPDATE content_inputs SET status = 'failed', error = $1 WHERE id = $2 AND user_id = $3`, [error, id, userId]);
}

// ---------------- onboarding_sessions (Kart: Otomatik onboarding zinciri) ----------------

export type OnboardingStepName = "crawl" | "profile" | "competitors" | "topics" | "prompts";
export type OnboardingStepStatus = "pending" | "running" | "ready" | "error";

export interface OnboardingSessionRow {
  id: number;
  userId: number;
  url: string;
  language: "tr" | "en";
  country: string;
  crawlStatus: OnboardingStepStatus;
  crawlResult: any | null;
  crawlError: string | null;
  profileStatus: OnboardingStepStatus;
  profileResult: any | null;
  profileError: string | null;
  competitorsStatus: OnboardingStepStatus;
  competitorsResult: any | null;
  competitorsError: string | null;
  topicsStatus: OnboardingStepStatus;
  topicsResult: any | null;
  topicsError: string | null;
  promptsStatus: OnboardingStepStatus;
  promptsResult: any | null;
  promptsError: string | null;
  /** Kart: Değişiklikte yeniden üretim — hash of the (description, industry) pair the
   * current topicsResult/promptsResult were generated from, and the exact productTags
   * list used, so a client about to enter the topics step can ask "did anything that
   * matters change" without re-running generation. Null until topics have been
   * generated at least once. */
  topicsInputHash: string | null;
  topicsInputProducts: string[];
  createdAt: string;
  updatedAt: string;
}

function parseJsonOrNull(v: string | null): any | null {
  if (!v) return null;
  try {
    return JSON.parse(v);
  } catch {
    return null;
  }
}

function rowToOnboardingSession(row: any): OnboardingSessionRow {
  return {
    id: row.id,
    userId: row.user_id,
    url: row.url,
    language: row.language,
    country: row.country,
    crawlStatus: row.crawl_status,
    crawlResult: parseJsonOrNull(row.crawl_result_json),
    crawlError: row.crawl_error,
    profileStatus: row.profile_status,
    profileResult: parseJsonOrNull(row.profile_result_json),
    profileError: row.profile_error,
    competitorsStatus: row.competitors_status,
    competitorsResult: parseJsonOrNull(row.competitors_result_json),
    competitorsError: row.competitors_error,
    topicsStatus: row.topics_status,
    topicsResult: parseJsonOrNull(row.topics_result_json),
    topicsError: row.topics_error,
    promptsStatus: row.prompts_status,
    promptsResult: parseJsonOrNull(row.prompts_result_json),
    promptsError: row.prompts_error,
    topicsInputHash: row.topics_input_hash ?? null,
    topicsInputProducts: (() => {
      try {
        const parsed = JSON.parse(row.topics_input_products_json ?? "[]");
        return Array.isArray(parsed) ? parsed.filter((p: any) => typeof p === "string") : [];
      } catch {
        return [];
      }
    })(),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

export async function createOnboardingSession(userId: number, url: string, language: "tr" | "en", country: string): Promise<number> {
  await ensureSchema();
  const row = await one<{ id: number }>(
    `INSERT INTO onboarding_sessions (user_id, url, language, country) VALUES ($1, $2, $3, $4) RETURNING id`,
    [userId, url, language, country]
  );
  return row!.id;
}

export async function getOnboardingSession(userId: number, id: number): Promise<OnboardingSessionRow | null> {
  await ensureSchema();
  const row = await one(`SELECT * FROM onboarding_sessions WHERE id = $1 AND user_id = $2`, [id, userId]);
  return row ? rowToOnboardingSession(row) : null;
}

/** Column names are from the fixed OnboardingStepName union (never request input), so building
 * the SQL with them interpolated is safe — values themselves still go through $-params. */
export async function updateOnboardingStep(
  id: number,
  step: OnboardingStepName,
  patch: { status: OnboardingStepStatus; result?: unknown; error?: string | null }
): Promise<void> {
  await ensureSchema();
  const resultCol = `${step}_result_json`;
  const statusCol = `${step}_status`;
  const errorCol = `${step}_error`;
  await exec(
    `UPDATE onboarding_sessions SET ${statusCol} = $1, ${resultCol} = $2, ${errorCol} = $3, updated_at = now() WHERE id = $4`,
    [patch.status, patch.result !== undefined ? JSON.stringify(patch.result) : null, patch.error ?? null, id]
  );
}

/** Kart: Değişiklikte yeniden üretim — stamps the (description, industry) hash and the
 * exact productTags list that topics_result_json/prompts_result_json were just generated
 * from. Called right after a successful topics+prompts generation, both the very first
 * time (lib/onboarding-engine.ts's runOnboardingChain) and on every later regenerate call
 * (app/api/onboarding/sessions/[id]/regenerate/route.ts) — always together with
 * updateOnboardingStep("topics", ...) so the snapshot and the result it describes never
 * drift apart. */
export async function setOnboardingTopicsInputSnapshot(id: number, hash: string, products: string[]): Promise<void> {
  await ensureSchema();
  await exec(
    `UPDATE onboarding_sessions SET topics_input_hash = $1, topics_input_products_json = $2, updated_at = now() WHERE id = $3`,
    [hash, JSON.stringify(products), id]
  );
}

/** Marks every step that hasn't already settled (ready/error) as 'error' with the same
 * message — used when an earlier required step (e.g. crawl) fails and nothing downstream can
 * meaningfully run, so the session doesn't sit stuck on 'pending'/'running' forever. */
export async function failRemainingOnboardingSteps(id: number, fromStep: OnboardingStepName, message: string): Promise<void> {
  await ensureSchema();
  const order: OnboardingStepName[] = ["crawl", "profile", "competitors", "topics", "prompts"];
  const idx = order.indexOf(fromStep);
  for (const step of order.slice(idx)) {
    const col = `${step}_status`;
    await exec(
      `UPDATE onboarding_sessions SET ${col} = 'error', ${step}_error = $1, updated_at = now() WHERE id = $2 AND ${col} != 'ready' AND ${col} != 'error'`,
      [message, id]
    );
  }
}

// ---------------- onboarding_domain_cache (Kart: Domain bazlı önbellek) ----------------

const DOMAIN_CACHE_TTL_DAYS = 7;

export interface OnboardingDomainCacheRow {
  domain: string;
  crawlResult: any;
  profileResult: any;
  competitorsResult: any;
  topicsResult: any;
  promptsResult: any;
  topicsInputHash: string;
  topicsInputProducts: string[];
  updatedAt: string;
}

/** Null when there's no cached row for this domain, or when the row is older than the 7-day
 * TTL — an expired row is left in place (not deleted here); the next real, non-cached chain
 * run for that domain overwrites it via setOnboardingDomainCache's upsert. */
export async function getOnboardingDomainCache(domain: string): Promise<OnboardingDomainCacheRow | null> {
  await ensureSchema();
  const row = await one<any>(
    `SELECT * FROM onboarding_domain_cache WHERE domain = $1 AND updated_at > now() - interval '${DOMAIN_CACHE_TTL_DAYS} days'`,
    [domain]
  );
  if (!row) return null;
  return {
    domain: row.domain,
    crawlResult: parseJsonOrNull(row.crawl_result_json),
    profileResult: parseJsonOrNull(row.profile_result_json),
    competitorsResult: parseJsonOrNull(row.competitors_result_json),
    topicsResult: parseJsonOrNull(row.topics_result_json),
    promptsResult: parseJsonOrNull(row.prompts_result_json),
    topicsInputHash: row.topics_input_hash,
    topicsInputProducts: (() => {
      try {
        const parsed = JSON.parse(row.topics_input_products_json ?? "[]");
        return Array.isArray(parsed) ? parsed.filter((p: any) => typeof p === "string") : [];
      } catch {
        return [];
      }
    })(),
    updatedAt: toIso(row.updated_at),
  };
}

/** Upserts the full chain's output for a domain. Called once by runOnboardingChain, only after
 * a real (non-cached) run finishes with every step — crawl, profile, competitors, topics,
 * prompts — successfully; a run where e.g. rakip önerisi failed is deliberately never cached,
 * so a later cache hit can never silently replay a partial/failed result as if it were a full
 * one. Demo-mode output is cached too, same as every other part of the app — it stays clearly
 * [DEMO DATA]-labeled inside the stored JSON itself, so replaying it from cache is no less
 * honest than generating the same placeholder again from scratch. */
export async function setOnboardingDomainCache(
  domain: string,
  data: {
    crawlResult: unknown;
    profileResult: unknown;
    competitorsResult: unknown;
    topicsResult: unknown;
    promptsResult: unknown;
    topicsInputHash: string;
    topicsInputProducts: string[];
  }
): Promise<void> {
  await ensureSchema();
  await exec(
    `INSERT INTO onboarding_domain_cache
       (domain, crawl_result_json, profile_result_json, competitors_result_json, topics_result_json, prompts_result_json, topics_input_hash, topics_input_products_json, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, now())
     ON CONFLICT (domain) DO UPDATE SET
       crawl_result_json = EXCLUDED.crawl_result_json,
       profile_result_json = EXCLUDED.profile_result_json,
       competitors_result_json = EXCLUDED.competitors_result_json,
       topics_result_json = EXCLUDED.topics_result_json,
       prompts_result_json = EXCLUDED.prompts_result_json,
       topics_input_hash = EXCLUDED.topics_input_hash,
       topics_input_products_json = EXCLUDED.topics_input_products_json,
       updated_at = now()`,
    [
      domain,
      JSON.stringify(data.crawlResult),
      JSON.stringify(data.profileResult),
      JSON.stringify(data.competitorsResult),
      JSON.stringify(data.topicsResult),
      JSON.stringify(data.promptsResult),
      data.topicsInputHash,
      JSON.stringify(data.topicsInputProducts),
    ]
  );
}

// ---------------- sıralama takibi ----------------

export interface RankKeyword {
  id: number;
  userId: number;
  domain: string;
  keyword: string;
  gl: string;
  lastPosition: number | null;
  lastUrl: string | null;
  lastCheckedAt: string | null;
  createdAt: string;
  /** Verinin geldiği yer: serpapi | serpbear */
  source: string;
  /** Son belirgin düşüş (ilk 10'dan çıkış ya da 3+ sıra kaybı; isRankDrop) */
  droppedAt: string | null;
}

function rowToRank(r: any): RankKeyword {
  return {
    id: r.id,
    userId: r.user_id,
    domain: r.domain,
    keyword: r.keyword,
    gl: r.gl,
    lastPosition: r.last_position ?? null,
    lastUrl: r.last_url ?? null,
    lastCheckedAt: r.last_checked_at ? toIso(r.last_checked_at) : null,
    createdAt: toIso(r.created_at),
    source: r.source ?? "serpapi",
    droppedAt: r.dropped_at ? toIso(r.dropped_at) : null,
  };
}

export async function addRankKeywords(userId: number, domain: string, keywords: string[], gl = "tr"): Promise<number> {
  await ensureSchema();
  let n = 0;
  for (const k of keywords) {
    const row = await one<any>(
      `INSERT INTO rank_keywords (user_id, domain, keyword, gl) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING RETURNING id`,
      [userId, domain, k, gl]
    );
    if (row) n++;
  }
  return n;
}

export async function listRankKeywords(userId: number): Promise<RankKeyword[]> {
  await ensureSchema();
  return (await many<any>(`SELECT * FROM rank_keywords WHERE user_id = $1 ORDER BY domain, keyword`, [userId])).map(rowToRank);
}

export async function listAllRankKeywords(): Promise<RankKeyword[]> {
  await ensureSchema();
  return (await many<any>(`SELECT * FROM rank_keywords ORDER BY user_id`)).map(rowToRank);
}

export async function deleteRankKeyword(userId: number, id: number): Promise<void> {
  await ensureSchema();
  await exec(`DELETE FROM rank_keywords WHERE id = $1 AND user_id = $2`, [id, userId]);
}

export async function saveRankCheck(id: number, position: number | null, url: string | null, serp?: SerpSnap): Promise<void> {
  await ensureSchema();
  await exec(`INSERT INTO rank_history (keyword_id, position, url, serp_json) VALUES ($1, $2, $3, $4)`, [id, position, url, serp ? JSON.stringify(serp) : null]);
  const drop = await rankDropped(id, position);
  await exec(`UPDATE rank_keywords SET last_position = $1, last_url = $2, last_checked_at = now(), dropped_at = CASE WHEN $4 THEN now() ELSE dropped_at END WHERE id = $3`, [position, url, id, drop]);
}

/** Bir kelimenin Google ilk 10'u kaydedilmiş son iki kontrolü (yeniden eskiye); "neden düştü" için. */
export async function rankSerps(userId: number, keywordId: number): Promise<{ position: number | null; at: string; serp: SerpSnap }[]> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT h.position, h.checked_at, h.serp_json FROM rank_history h JOIN rank_keywords k ON k.id = h.keyword_id
      WHERE k.user_id = $1 AND h.keyword_id = $2 AND h.serp_json IS NOT NULL ORDER BY h.checked_at DESC LIMIT 2`,
    [userId, keywordId]
  );
  return rows.map((r) => ({ position: r.position, at: toIso(r.checked_at), serp: JSON.parse(r.serp_json) }));
}

/** Bir sitenin takip edilen her kelimesi için kaydedilmiş en son ilk 10 sonuç (rakip kıyaslama). */
export async function latestRankSerps(userId: number, domain: string): Promise<{ keyword: string; gl: string; at: string; serp: SerpSnap }[]> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT DISTINCT ON (k.id) k.keyword, k.gl, h.checked_at, h.serp_json FROM rank_keywords k JOIN rank_history h ON h.keyword_id = k.id
      WHERE k.user_id = $1 AND lower(regexp_replace(k.domain, '^(https?://)?(www\\.)?', '')) = $2 AND h.serp_json IS NOT NULL
      ORDER BY k.id, h.checked_at DESC`,
    [userId, domain.toLowerCase().replace(/^(https?:\/\/)?(www\.)?/, "").replace(/\/.*$/, "")]
  );
  return rows.map((r) => ({ keyword: r.keyword, gl: r.gl, at: toIso(r.checked_at), serp: JSON.parse(r.serp_json) }));
}

/** Dönem başındaki ilk 10: kelime başına o tarihten önceki son kontrol, yoksa sonraki ilk kontrol. */
export async function rankSerpsAt(userId: number, domain: string, atIso: string): Promise<{ keyword: string; at: string; serp: SerpSnap }[]> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT DISTINCT ON (k.id) k.keyword, h.checked_at, h.serp_json FROM rank_keywords k JOIN rank_history h ON h.keyword_id = k.id
      WHERE k.user_id = $1 AND lower(regexp_replace(k.domain, '^(https?://)?(www\\.)?', '')) = $2 AND h.serp_json IS NOT NULL
      ORDER BY k.id, (h.checked_at <= $3) DESC, CASE WHEN h.checked_at <= $3 THEN -extract(epoch FROM h.checked_at) ELSE extract(epoch FROM h.checked_at) END`,
    [userId, domain.toLowerCase().replace(/^(https?:\/\/)?(www\.)?/, "").replace(/\/.*$/, ""), atIso]
  );
  return rows.map((r) => ({ keyword: r.keyword, at: toIso(r.checked_at), serp: JSON.parse(r.serp_json) }));
}

/** SERP Sensörü: bir sitenin takip edilen kelimelerinde son N gündeki tüm ilk 10 kayıtları. */
export async function rankSerpHistory(userId: number, domain: string, days = 30): Promise<{ keywordId: number; keyword: string; at: string; serp: SerpSnap }[]> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT k.id, k.keyword, h.checked_at, h.serp_json FROM rank_keywords k JOIN rank_history h ON h.keyword_id = k.id
      WHERE k.user_id = $1 AND lower(regexp_replace(k.domain, '^(https?://)?(www\\.)?', '')) = $2 AND h.serp_json IS NOT NULL
        AND h.checked_at > now() - make_interval(days => $3::int)
      ORDER BY k.id, h.checked_at`,
    [userId, domain.toLowerCase().replace(/^(https?:\/\/)?(www\.)?/, "").replace(/\/.*$/, ""), days]
  );
  return rows.map((r) => ({ keywordId: r.id, keyword: r.keyword, at: toIso(r.checked_at), serp: JSON.parse(r.serp_json) }));
}

/** Her takip edilen kelimenin en son kaydedilen ilk 10'u (KD için; yeni arama yapılmaz). */
export async function latestSerpByKeywordId(userId: number): Promise<Map<number, SerpSnap>> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT DISTINCT ON (h.keyword_id) h.keyword_id, h.serp_json FROM rank_history h JOIN rank_keywords k ON k.id = h.keyword_id
      WHERE k.user_id = $1 AND h.serp_json IS NOT NULL ORDER BY h.keyword_id, h.checked_at DESC`,
    [userId]
  );
  return new Map(rows.map((r) => [r.keyword_id as number, JSON.parse(r.serp_json) as SerpSnap]));
}

export interface MapPlace { name: string; placeId: string | null; lat: number; lng: number; address: string | null }
export interface MapScan { id: number; place: MapPlace; keyword: string; size: number; radiusKm: number; cells: GridCell[]; createdAt: string; weekly: boolean; dropPoints?: number; projectDomain?: string | null }

export async function saveMapScan(userId: number, scan: Omit<MapScan, "id" | "createdAt">, dropPoints = 0): Promise<number> {
  await ensureSchema();
  const r = await one<any>(
    `INSERT INTO map_scans (user_id, place_json, keyword, size, radius_km, cells_json, weekly, drop_points, project_domain) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
    [userId, JSON.stringify(scan.place), scan.keyword, scan.size, scan.radiusKm, JSON.stringify(scan.cells), scan.weekly, dropPoints, scan.projectDomain ?? null],
  );
  return r.id;
}

/** Aynı işletme + kelimenin en son taraması (düşüş karşılaştırması için). */
export async function latestMapScanFor(userId: number, keyword: string, placeName: string): Promise<{ size: number; cells: GridCell[] } | null> {
  await ensureSchema();
  const r = await one<any>(
    `SELECT size, cells_json FROM map_scans WHERE user_id = $1 AND lower(keyword) = lower($2) AND place_json::jsonb->>'name' = $3 ORDER BY created_at DESC LIMIT 1`,
    [userId, keyword, placeName],
  );
  return r ? { size: r.size, cells: JSON.parse(r.cells_json) } : null;
}

/** Kullanıcı harita sayfasını son açtığından beri sırası düşen taramalar (üst bar uyarısı). */
export async function countFreshMapDrops(userId: number): Promise<number> {
  await ensureSchema();
  const r = await one<any>(
    `SELECT count(*)::int AS n FROM map_scans m JOIN users u ON u.id = m.user_id WHERE m.user_id = $1 AND m.drop_points > 0 AND m.created_at > COALESCE(u.map_seen_at, '-infinity')`,
    [userId],
  );
  return r?.n ?? 0;
}

export async function markMapSeen(userId: number): Promise<void> {
  await ensureSchema();
  await many(`UPDATE users SET map_seen_at = now() WHERE id = $1`, [userId]);
}

/** Haftalık tekrar yalnızca en son taramada durur: yeni tarama bayrağı devralır. */
export async function setMapScanWeekly(userId: number, id: number, weekly: boolean): Promise<void> {
  await ensureSchema();
  await many(`UPDATE map_scans SET weekly = $3 WHERE user_id = $1 AND id = $2`, [userId, id, weekly]);
  // Aynı işletme + kelime için tek haftalık takip: diğerlerinin bayrağı kalkar.
  if (weekly)
    await many(
      `UPDATE map_scans o SET weekly = false FROM map_scans n
        WHERE n.id = $2 AND o.user_id = $1 AND o.id <> n.id AND o.weekly AND lower(o.keyword) = lower(n.keyword)
          AND o.place_json::jsonb->>'name' = n.place_json::jsonb->>'name'`,
      [userId, id],
    );
}

/** Haftalık işaretli ve son taraması 7 günden eski olanlar (cron). */
export async function listDueMapScans(limit = 3): Promise<(MapScan & { userId: number })[]> {
  await ensureSchema();
  const rows = await many<any>(`SELECT * FROM map_scans WHERE weekly AND created_at < now() - interval '7 days' ORDER BY created_at LIMIT $1`, [limit]);
  return rows.map((r) => ({ userId: r.user_id, id: r.id, place: JSON.parse(r.place_json), keyword: r.keyword, size: r.size, radiusKm: Number(r.radius_km), cells: JSON.parse(r.cells_json), createdAt: toIso(r.created_at), weekly: r.weekly, projectDomain: r.project_domain ?? null }));
}

export async function listMapScans(userId: number, limit = 30): Promise<MapScan[]> {
  await ensureSchema();
  const rows = await many<any>(`SELECT * FROM map_scans WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2`, [userId, limit]);
  return rows.map((r) => ({ id: r.id, place: JSON.parse(r.place_json), keyword: r.keyword, size: r.size, radiusKm: Number(r.radius_km), cells: JSON.parse(r.cells_json), createdAt: toIso(r.created_at), weekly: r.weekly, dropPoints: r.drop_points ?? 0, projectDomain: r.project_domain ?? null }));
}

/** Son 24 saatte harcanan harita araması (ızgara noktası) sayısı: paylaşılan SerpApi kotasını korumak için. */
export async function mapSearchesLastDay(userId: number): Promise<number> {
  await ensureSchema();
  const r = await one<any>(`SELECT COALESCE(SUM(size * size), 0)::int AS n FROM map_scans WHERE user_id = $1 AND created_at > now() - interval '1 day'`, [userId]);
  return r?.n ?? 0;
}

/** Bir projenin (site) son taramaları, eskiden yeniye (aylık rapor). Proje bağı olmayan eski taramalar girmez. */
export async function mapScansForDomain(userId: number, domain: string, limit = 300): Promise<MapScan[]> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT * FROM (SELECT * FROM map_scans WHERE user_id = $1 AND project_domain = $2 ORDER BY created_at DESC LIMIT $3) t ORDER BY created_at`,
    [userId, domain.toLowerCase().replace(/^www\./, ""), limit],
  );
  return rows.map((r) => ({ id: r.id, place: JSON.parse(r.place_json), keyword: r.keyword, size: r.size, radiusKm: Number(r.radius_km), cells: JSON.parse(r.cells_json), createdAt: toIso(r.created_at), weekly: r.weekly, projectDomain: r.project_domain }));
}

export async function deleteMapScan(userId: number, id: number): Promise<void> {
  await ensureSchema();
  await many(`DELETE FROM map_scans WHERE user_id = $1 AND id = $2`, [userId, id]);
}

/** Son 60 günün sıralama geçmişi (anahtar kelime başına). */
export async function rankHistory(userId: number): Promise<Record<number, { position: number | null; at: string }[]>> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT h.keyword_id, h.position, h.checked_at FROM rank_history h JOIN rank_keywords k ON k.id = h.keyword_id
      WHERE k.user_id = $1 AND h.checked_at >= now() - interval '60 days' ORDER BY h.checked_at`,
    [userId]
  );
  const out: Record<number, { position: number | null; at: string }[]> = {};
  for (const r of rows) (out[r.keyword_id] ??= []).push({ position: r.position, at: toIso(r.checked_at) });
  return out;
}

/** Sıralama geçmişine dış kaynaktan (SerpBear) belirli bir tarihli kayıt ekler; aynı gün varsa atlar. */
export async function importRankPoint(id: number, position: number | null, url: string | null, at: Date): Promise<boolean> {
  await ensureSchema();
  const exists = await one<any>(`SELECT 1 FROM rank_history WHERE keyword_id = $1 AND checked_at::date = $2::date`, [id, at.toISOString()]);
  if (exists) return false;
  await exec(`INSERT INTO rank_history (keyword_id, position, url, checked_at) VALUES ($1, $2, $3, $4)`, [id, position, url, at.toISOString()]);
  return true;
}

export async function setRankLatest(id: number, position: number | null, url: string | null, at: Date, source: string): Promise<void> {
  await ensureSchema();
  const drop = await rankDropped(id, position);
  await exec(`UPDATE rank_keywords SET last_position = $1, last_url = $2, last_checked_at = $3, source = $4, dropped_at = CASE WHEN $6 THEN now() ELSE dropped_at END WHERE id = $5`, [position, url, at.toISOString(), source, id, drop]);
}

/** Yeni ölçüm bir önceki son sıraya göre uyarılık düşüş mü (lib/rank-explain isRankDrop). */
async function rankDropped(id: number, position: number | null): Promise<boolean> {
  const r = await one<any>(`SELECT last_position, last_checked_at FROM rank_keywords WHERE id = $1`, [id]);
  return !!r?.last_checked_at && isRankDrop(r.last_position, position);
}

/** Sıra Takibi sayfası son açıldığından beri sırası düşen kelimeler (üst bar uyarısı). */
export async function countFreshRankDrops(userId: number): Promise<number> {
  await ensureSchema();
  const r = await one<any>(
    `SELECT count(*)::int AS n FROM rank_keywords k JOIN users u ON u.id = k.user_id WHERE k.user_id = $1 AND k.dropped_at > COALESCE(u.rank_seen_at, '-infinity')`,
    [userId],
  );
  return r?.n ?? 0;
}

export async function markRankSeen(userId: number): Promise<void> {
  await ensureSchema();
  await exec(`UPDATE users SET rank_seen_at = now() WHERE id = $1`, [userId]);
}

export async function rankKeywordId(userId: number, domain: string, keyword: string, gl: string): Promise<number> {
  await ensureSchema();
  const row =
    (await one<any>(`INSERT INTO rank_keywords (user_id, domain, keyword, gl) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING RETURNING id`, [userId, domain, keyword, gl])) ??
    (await one<any>(`SELECT id FROM rank_keywords WHERE user_id = $1 AND domain = $2 AND keyword = $3 AND gl = $4`, [userId, domain, keyword, gl]));
  return row.id;
}

// ---------------- kullanıcı entegrasyonları (SerpApi, SerpBear, ogimg, Google Ads) ----------------

export interface IntegrationRow {
  provider: string;
  config: Record<string, string>;
  /** Gizli alanların yalnızca maskeli hâli — istemciye bu gider. */
  secretsMasked: Record<string, string>;
  updatedAt: string;
}

const parseObj = (s: string): Record<string, string> => {
  try {
    const o = JSON.parse(s);
    return o && typeof o === "object" ? o : {};
  } catch {
    return {};
  }
};

export async function listIntegrations(userId: number): Promise<IntegrationRow[]> {
  await ensureSchema();
  const rows = await many<any>(`SELECT * FROM user_integrations WHERE user_id = $1`, [userId]);
  return rows.map((r) => {
    const sec = parseObj(openSecret(r.secrets_json));
    return {
      provider: r.provider,
      config: parseObj(r.config_json),
      secretsMasked: Object.fromEntries(Object.entries(sec).filter(([, v]) => v).map(([k, v]) => [k, maskSecret(String(v))])),
      updatedAt: toIso(r.updated_at),
    };
  });
}

/** Sunucu tarafı — ham gizli değerleri içerir. İstemciye ASLA gönderme. */
export async function getIntegration(userId: number, provider: string): Promise<{ config: Record<string, string>; secrets: Record<string, string> } | null> {
  await ensureSchema();
  const r = await one<any>(`SELECT * FROM user_integrations WHERE user_id = $1 AND provider = $2`, [userId, provider]);
  return r ? { config: parseObj(r.config_json), secrets: parseObj(openSecret(r.secrets_json)) } : null;
}

/** Paylaşılan Google servis hesabı yüzünden aynı GA4 mülkü / GSC sitesi tek hesaba bağlanabilir (başka müşterinin verisi okunmasın). */
export async function googleSourceTaken(userId: number, propertyId: string, gscSite: string): Promise<boolean> {
  await ensureSchema();
  const r = await one<any>(
    `SELECT 1 FROM user_integrations WHERE provider = 'google_analytics' AND user_id <> $1
       AND config_json::jsonb->>'_status' = 'ok'
       AND (config_json::jsonb->>'propertyId' = $2 OR ($3 <> '' AND lower(config_json::jsonb->>'gscSite') = lower($3))) LIMIT 1`,
    [userId, propertyId, gscSite],
  );
  return !!r;
}

/** Boş bırakılan gizli alanlar mevcut değeri korur. */
export async function saveIntegration(userId: number, provider: string, config: Record<string, string>, secrets: Record<string, string>): Promise<void> {
  await ensureSchema();
  const cur = await getIntegration(userId, provider);
  const merged = { ...(cur?.secrets ?? {}) };
  for (const [k, v] of Object.entries(secrets)) if (v) merged[k] = v;
  await exec(
    `INSERT INTO user_integrations (user_id, provider, config_json, secrets_json, updated_at) VALUES ($1, $2, $3, $4, now())
     ON CONFLICT (user_id, provider) DO UPDATE SET config_json = EXCLUDED.config_json, secrets_json = EXCLUDED.secrets_json, updated_at = now()`,
    [userId, provider, JSON.stringify(config), sealSecret(JSON.stringify(merged))]
  );
}

/** Uygulama sahibi: ADMIN_EMAIL tanımlıysa o kullanıcı, değilse ilk kayıt olan kullanıcı. */
export async function getAppOwnerId(): Promise<number | null> {
  await ensureSchema();
  const email = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  if (email) {
    const r = await one<any>(`SELECT id FROM users WHERE lower(email) = $1`, [email]);
    if (r) return r.id;
  }
  // Ortak demo hesabı, misafir ve ortak girişsiz hesap asla uygulama sahibi olamaz (aksi halde ilk misafir AI anahtarlarını/admin'i ele geçirirdi).
  const r = await one<any>(`SELECT id FROM users WHERE email <> 'demo@epicsem.local' AND email NOT LIKE '%@guest.epicsem.local' ORDER BY id ASC LIMIT 1`, []);
  return r ? r.id : null;
}

export async function deleteIntegration(userId: number, provider: string): Promise<void> {
  await ensureSchema();
  await exec(`DELETE FROM user_integrations WHERE user_id = $1 AND provider = $2`, [userId, provider]);
}

export async function usersWithIntegration(provider: string): Promise<number[]> {
  await ensureSchema();
  return (await many<any>(`SELECT user_id FROM user_integrations WHERE provider = $1`, [provider])).map((r) => r.user_id);
}

/** Backlink sonuçları önbelleği (Ahrefs API birimi ve Bing kotası harcamamak için). */
export async function getBacklinkCache<T>(userId: number, key: string, maxAgeHours = 24): Promise<{ data: T; createdAt: string } | null> {
  await ensureSchema();
  const r = await one<any>(`SELECT data_json, created_at FROM backlink_cache WHERE user_id = $1 AND cache_key = $2 AND created_at > now() - ($3 || ' hours')::interval`, [userId, key, String(maxAgeHours)]);
  if (!r) return null;
  try {
    return { data: JSON.parse(r.data_json) as T, createdAt: toIso(r.created_at) };
  } catch {
    return null;
  }
}

export async function setBacklinkCache(userId: number, key: string, data: unknown): Promise<void> {
  await ensureSchema();
  await exec(
    `INSERT INTO backlink_cache (user_id, cache_key, data_json, created_at) VALUES ($1, $2, $3, now())
     ON CONFLICT (user_id, cache_key) DO UPDATE SET data_json = EXCLUDED.data_json, created_at = now()`,
    [userId, key, JSON.stringify(data)]
  );
}

// ---------------- Kayıt listesi (citation) ----------------

export interface CitationProfile {
  bizType?: string;
  name?: string;
  address?: string;
  phone?: string;
  email?: string;
  category?: string;
  description?: string;
  texts?: Record<string, unknown> | null;
}

export async function getCitationProfile(userId: number, site: string): Promise<CitationProfile> {
  await ensureSchema();
  const r = await one<any>(`SELECT data_json FROM citation_profiles WHERE user_id = $1 AND site = $2`, [userId, site]);
  try {
    return r ? JSON.parse(r.data_json) : {};
  } catch {
    return {};
  }
}

export async function saveCitationProfile(userId: number, site: string, data: CitationProfile): Promise<void> {
  await ensureSchema();
  await exec(
    `INSERT INTO citation_profiles (user_id, site, data_json, updated_at) VALUES ($1, $2, $3, now())
     ON CONFLICT (user_id, site) DO UPDATE SET data_json = EXCLUDED.data_json, updated_at = now()`,
    [userId, site, JSON.stringify(data)]
  );
}

export interface CitationStatusRow {
  dirId: string;
  status: string;
  listingUrl: string | null;
  linkFound: boolean | null;
  checkedAt: string | null;
}

export async function listCitationStatus(userId: number, site: string): Promise<CitationStatusRow[]> {
  await ensureSchema();
  const rows = await many<any>(`SELECT * FROM citation_status WHERE user_id = $1 AND site = $2`, [userId, site]);
  return rows.map((r) => ({ dirId: r.dir_id, status: r.status, listingUrl: r.listing_url ?? null, linkFound: r.link_found ?? null, checkedAt: r.checked_at ? toIso(r.checked_at) : null }));
}

export async function setCitationStatus(userId: number, site: string, dirId: string, patch: { status?: string; listingUrl?: string | null; linkFound?: boolean | null; checked?: boolean }): Promise<void> {
  await ensureSchema();
  await exec(
    `INSERT INTO citation_status (user_id, site, dir_id, status, listing_url, link_found, checked_at, updated_at)
     VALUES ($1, $2, $3, COALESCE($4, 'todo'), $5, $6, CASE WHEN $7 THEN now() ELSE NULL END, now())
     ON CONFLICT (user_id, site, dir_id) DO UPDATE SET
       status = COALESCE($4, citation_status.status),
       listing_url = CASE WHEN $8 THEN $5 ELSE citation_status.listing_url END,
       link_found = CASE WHEN $9 THEN $6 ELSE citation_status.link_found END,
       checked_at = CASE WHEN $7 THEN now() ELSE citation_status.checked_at END,
       updated_at = now()`,
    [userId, site, dirId, patch.status ?? null, patch.listingUrl ?? null, patch.linkFound ?? null, !!patch.checked, patch.listingUrl !== undefined, patch.linkFound !== undefined]
  );
}

// ---------------- LLM Marka Monitörleri (Arvow tarzı liste) ----------------

export interface BrandMonitorRow {
  brandName: string;
  brandDomain: string;
  lastRunAt: string;
  runs: number;
  prompts: number;
  engines: number;
  visibility: number | null; // 0-1
  sentiment: number | null; // 0-100
  demoMode: boolean;
}

/** Her marka (alan adı) için en son GEO koşusu: prompt sayısı, görünürlük, duygu. */
export async function listBrandMonitors(userId: number): Promise<BrandMonitorRow[]> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT DISTINCT ON (brand_domain) brand_domain, brand_name, created_at, demo_mode, summaries_json, runs_json,
            COUNT(*) OVER (PARTITION BY brand_domain) AS runs
       FROM geo_runs WHERE user_id = $1
      ORDER BY brand_domain, id DESC`,
    [userId]
  );
  return rows
    .map((r) => {
      const summaries: GeoVisibilitySummary[] = JSON.parse(r.summaries_json || "[]");
      const runs: GeoRunResult[] = r.runs_json ? JSON.parse(r.runs_json) : [];
      const own = summaries.find((s) => s.domain === r.brand_domain) ?? summaries[0];
      return {
        brandName: r.brand_name,
        brandDomain: r.brand_domain,
        lastRunAt: toIso(r.created_at),
        runs: Number(r.runs),
        prompts: new Set(runs.map((x) => x.promptText)).size,
        engines: new Set(runs.map((x) => x.engine)).size,
        visibility: own ? own.visibility : null,
        sentiment: own?.avgSentiment ?? null,
        demoMode: !!r.demo_mode,
      };
    })
    .sort((a, b) => b.lastRunAt.localeCompare(a.lastRunAt));
}

/** Proje (müşteri) bilgilerini güncelle — sahiplik kontrollü. */
export async function updateClient(userId: number, id: number, params: { name?: string; domain?: string; competitors?: { name: string; domain: string }[]; aliases?: string[] }): Promise<Client | null> {
  await ensureSchema();
  const cur = await getClient(userId, id);
  if (!cur) return null;
  const row = await one<any>(
    `UPDATE clients SET name = $1, domain = $2, competitors_json = $3, aliases_json = $4 WHERE id = $5 AND user_id = $6 RETURNING *`,
    [params.name ?? cur.name, params.domain ?? cur.domain, JSON.stringify(params.competitors ?? cur.competitors), JSON.stringify(params.aliases ?? cur.aliases), id, userId]
  );
  const changed = (params.aliases && JSON.stringify(params.aliases) !== JSON.stringify(cur.aliases)) || (params.competitors && JSON.stringify(params.competitors) !== JSON.stringify(cur.competitors));
  if (row && changed) await rebuildGeoRuns(userId, rowToClient(row)).catch((e) => console.error("[geo] eski testler yeniden hesaplanamadı", e));
  return row ? rowToClient(row) : null;
}

/**
 * Rakipler ya da alt markalar değişince o markanın kayıtlı GEO testleri, testin kendi hesabıyla (geo-engine)
 * yeniden kurulur: "anıldı" (alt markalarla), marka özeti/ses payı/sıra, konu ve kaynak dağılımı.
 * Böylece pano, Genel Bakış geçmişi, monitörler ve rapor aynı markaları ve aynı sayıları gösterir.
 */
async function rebuildGeoRuns(userId: number, c: Client): Promise<void> {
  const { summarizeVisibility, computeShareOfVoice, summarizeByTopic, computeSourceDistribution } = await import("./geo-engine");
  const d = c.domain.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
  const rows = await many<any>(
    `SELECT id, brand_name, brand_domain, runs_json FROM geo_runs
      WHERE user_id = $1 AND brand_domain IN ($2, $3) AND runs_json IS NOT NULL ORDER BY id DESC LIMIT 200`,
    [userId, d, `www.${d}`]
  );
  const comps = c.competitors.filter((x) => x.name && x.domain);
  const types = await sourceTypesFor(userId, c.domain);
  for (const r of rows) {
    const own = { name: r.brand_name || c.name, domain: r.brand_domain, aliases: c.aliases ?? [] };
    const runs = recountWithAliases(JSON.parse(r.runs_json), own);
    if (!runs.length) continue;
    const summaries = computeShareOfVoice(summarizeVisibility(runs, [own, ...comps]))
      .sort((a, b) => b.visibility - a.visibility)
      .map((x, i) => ({ ...x, rank: i + 1 }));
    await exec(
      `UPDATE geo_runs SET runs_json = $1, summaries_json = $2, topic_breakdown_json = $3, source_distribution_json = $4, competitors_json = $5 WHERE id = $6 AND user_id = $7`,
      [JSON.stringify(runs), JSON.stringify(summaries), JSON.stringify(summarizeByTopic(runs)), JSON.stringify(applySourceTypes(computeSourceDistribution(runs, own, comps), types)), JSON.stringify(comps), r.id, userId]
    );
  }
}

// ---------------- Marka Monitörü otomatik çalıştırma ----------------

export interface MonitorSchedule {
  userId: number;
  brandDomain: string;
  active: boolean;
  intervalDays: number;
  lastAutoAt: string | null;
  lastError: string | null;
  /** Otomatik testin sabit soru seti (izleme açılırken seçilir); yoksa son testin bütün soruları. */
  prompts: { text: string; topic: string }[] | null;
}

async function ensureMonitorSchedules() {
  await ensureSchema();
  await exec(`CREATE TABLE IF NOT EXISTS brand_monitor_schedules (
    user_id INTEGER NOT NULL,
    brand_domain TEXT NOT NULL,
    active BOOLEAN NOT NULL DEFAULT false,
    interval_days INTEGER NOT NULL DEFAULT 7,
    last_auto_at TIMESTAMPTZ,
    last_error TEXT,
    PRIMARY KEY (user_id, brand_domain)
  )`, []);
  await exec(`ALTER TABLE brand_monitor_schedules ADD COLUMN IF NOT EXISTS prompts_json TEXT`, []);
}
const rowToSchedule = (r: any): MonitorSchedule => ({
  userId: r.user_id,
  brandDomain: r.brand_domain,
  active: !!r.active,
  intervalDays: 7, // GEO otomatik ölçümü yalnız haftalık; eski kayıtlardaki sıklık yok sayılır.
  lastAutoAt: r.last_auto_at ? toIso(r.last_auto_at) : null,
  lastError: r.last_error ?? null,
  prompts: r.prompts_json ? JSON.parse(r.prompts_json) : null,
});

export async function listMonitorSchedules(userId: number): Promise<MonitorSchedule[]> {
  await ensureMonitorSchedules();
  return (await many<any>(`SELECT * FROM brand_monitor_schedules WHERE user_id = $1`, [userId])).map(rowToSchedule);
}

export async function setMonitorSchedule(userId: number, brandDomain: string, p: { active?: boolean; intervalDays?: number; prompts?: { text: string; topic: string }[] }): Promise<MonitorSchedule> {
  await ensureMonitorSchedules();
  const row = await one<any>(
    `INSERT INTO brand_monitor_schedules (user_id, brand_domain, active, interval_days, prompts_json) VALUES ($1, $2, COALESCE($3, false), COALESCE($4, 7), $5)
     ON CONFLICT (user_id, brand_domain) DO UPDATE SET active = COALESCE($3, brand_monitor_schedules.active), interval_days = COALESCE($4, brand_monitor_schedules.interval_days),
       prompts_json = COALESCE($5, brand_monitor_schedules.prompts_json)
     RETURNING *`,
    [userId, brandDomain, p.active ?? null, p.intervalDays ?? null, p.prompts ? JSON.stringify(p.prompts) : null]
  );
  return rowToSchedule(row);
}

export async function markMonitorRun(userId: number, brandDomain: string, error: string | null): Promise<void> {
  await ensureMonitorSchedules();
  await exec(`UPDATE brand_monitor_schedules SET last_auto_at = now(), last_error = $3 WHERE user_id = $1 AND brand_domain = $2`, [userId, brandDomain, error]);
}

/** Sırası gelen aktif monitörler: son GEO testi (elle ya da otomatik) 7 günden eski olanlar. */
export async function listDueMonitorSchedules(): Promise<MonitorSchedule[]> {
  await ensureMonitorSchedules();
  const rows = await many<any>(
    `SELECT s.* FROM brand_monitor_schedules s
      WHERE s.active
        AND COALESCE((SELECT MAX(g.created_at) FROM geo_runs g WHERE g.user_id = s.user_id AND g.brand_domain = s.brand_domain), 'epoch')
            < now() - interval '7 days'
        AND COALESCE(s.last_auto_at, 'epoch') < now() - interval '12 hours'
      ORDER BY s.last_auto_at NULLS FIRST
      LIMIT 25`,
    []
  );
  return rows.map(rowToSchedule);
}

// ---------------- Proje ayarları (Arvow "Website & Brand") ----------------

export interface ProjectSettings {
  description?: string;
  language?: string; // tr, en, de…
  country?: string;
  audience?: string;
  tone?: "professional" | "friendly" | "expert" | "simple";
  address?: "siz" | "sen";
  voiceNotes?: string;
  avoid?: string;
  products?: string;
  usps?: string;
  cta?: string;
  /** Gerçek müşteri hikâyeleri / saha deneyimi — yazılarda örnek olarak kullanılır. */
  stories?: string;
  /** Yazar kutusu: "Ad Soyad, Unvan" ve kısa biyografi. */
  author?: string;
  authorBio?: string;
  /** Proje bazlı bilgi bankası (eskiden kullanıcı başına tekti). */
  knowledge?: string;
  /** Sektör (lib/sector-sources.ts id'si) — Backlinkler → Sektör kaynak haritası. */
  sector?: string;
  /** Elle düzeltilmiş kaynak tipleri: alan adı (www'suz) → tip (ör. petlebi.com → Retail). */
  sourceTypes?: Record<string, SourceDomainType>;
  /** Kullanıcının soru etiketleri: soru metni → etiketler (otomatik niyet etiketlerine eklenir). */
  promptTags?: Record<string, string[]>;
  /** Google AI Özeti'nde takip edilen kelimeler. */
  aioKeywords?: string[];
}

async function ensureClientSettings() {
  await ensureSchema();
  await exec(`ALTER TABLE clients ADD COLUMN IF NOT EXISTS settings_json TEXT NOT NULL DEFAULT '{}'`, []);
}

export async function getClientSettings(userId: number, clientId: number): Promise<ProjectSettings> {
  await ensureClientSettings();
  const row = await one<any>(`SELECT settings_json FROM clients WHERE id = $1 AND user_id = $2`, [clientId, userId]);
  try {
    return row ? (JSON.parse(row.settings_json || "{}") as ProjectSettings) : {};
  } catch {
    return {};
  }
}

export async function saveClientSettings(userId: number, clientId: number, s: ProjectSettings): Promise<void> {
  await ensureClientSettings();
  await exec(`UPDATE clients SET settings_json = $1 WHERE id = $2 AND user_id = $3`, [JSON.stringify(s), clientId, userId]);
}

/* ------------------------------------------------------------------ */
/* Etki ölçümü (Impact): yayınlanan yazı / off-page işinin bağlantılı soru setinde önce-sonra ölçümü */
/* ------------------------------------------------------------------ */

export interface ImpactResult {
  prompt: string;
  engine: string;
  mentioned: boolean;
  position: number | null;
  /** Cevapta anılan rakipler. */
  rivals: string[];
  /** Cevapta kaynak gösterilen alan adları. */
  sources: string[];
}
export interface ImpactCheck {
  at: string;
  results: ImpactResult[];
}
export interface ImpactTrack {
  id: number;
  domain: string;
  kind: "article" | "offpage";
  title: string;
  /** Yazı için taslak id'si, off-page için site/URL. */
  ref: string | null;
  targetPrompt: string;
  prompts: { text: string; intent: string; source: "target" | "generated" | "library" }[];
  engines: string[];
  baseline: ImpactCheck | null;
  checks: ImpactCheck[];
  doneAt: string | null;
  createdAt: string;
}

async function ensureImpact() {
  await ensureSchema();
  await exec(`CREATE TABLE IF NOT EXISTS impact_tracks (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    domain TEXT NOT NULL,
    kind TEXT NOT NULL,
    title TEXT NOT NULL,
    ref TEXT,
    target_prompt TEXT NOT NULL,
    prompts_json TEXT NOT NULL,
    engines_json TEXT NOT NULL,
    baseline_json TEXT,
    checks_json TEXT NOT NULL DEFAULT '[]',
    done_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`, []);
  await exec(`CREATE INDEX IF NOT EXISTS idx_impact_user_domain ON impact_tracks(user_id, domain)`, []);
  // Son deneme zamanı (başarılı ya da hatalı): hatalı takip sırayı sonsuza kadar tıkamasın.
  await exec(`ALTER TABLE impact_tracks ADD COLUMN IF NOT EXISTS last_attempt_at TIMESTAMPTZ`, []);
}

const rowToImpact = (r: any): ImpactTrack => ({
  id: r.id,
  domain: r.domain,
  kind: r.kind,
  title: r.title,
  ref: r.ref ?? null,
  targetPrompt: r.target_prompt,
  prompts: parseJsonOrNull(r.prompts_json) ?? [],
  engines: parseJsonOrNull(r.engines_json) ?? [],
  baseline: parseJsonOrNull(r.baseline_json),
  checks: parseJsonOrNull(r.checks_json) ?? [],
  doneAt: r.done_at ? toIso(r.done_at) : null,
  createdAt: toIso(r.created_at),
});

export async function createImpactTrack(userId: number, t: Omit<ImpactTrack, "id" | "checks" | "doneAt" | "createdAt"> & { doneAt?: string | null }): Promise<ImpactTrack> {
  await ensureImpact();
  const row = await one<any>(
    `INSERT INTO impact_tracks (user_id, domain, kind, title, ref, target_prompt, prompts_json, engines_json, baseline_json, done_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
    [userId, t.domain, t.kind, t.title, t.ref, t.targetPrompt, JSON.stringify(t.prompts), JSON.stringify(t.engines), t.baseline ? JSON.stringify(t.baseline) : null, t.doneAt ?? null]
  );
  return rowToImpact(row);
}

export async function listImpactTracks(userId: number, domain: string): Promise<ImpactTrack[]> {
  await ensureImpact();
  return (await many<any>(`SELECT * FROM impact_tracks WHERE user_id = $1 AND domain = $2 ORDER BY id DESC LIMIT 100`, [userId, domain])).map(rowToImpact);
}

export async function getImpactTrack(userId: number, id: number): Promise<ImpactTrack | null> {
  await ensureImpact();
  const r = await one<any>(`SELECT * FROM impact_tracks WHERE id = $1 AND user_id = $2`, [id, userId]);
  return r ? rowToImpact(r) : null;
}

export async function updateImpactTrack(userId: number, id: number, p: { doneAt?: string | null; checks?: ImpactCheck[]; baseline?: ImpactCheck }): Promise<void> {
  await ensureImpact();
  if (p.doneAt !== undefined) await exec(`UPDATE impact_tracks SET done_at = $1 WHERE id = $2 AND user_id = $3`, [p.doneAt, id, userId]);
  if (p.checks) await exec(`UPDATE impact_tracks SET checks_json = $1 WHERE id = $2 AND user_id = $3`, [JSON.stringify(p.checks), id, userId]);
  if (p.baseline) await exec(`UPDATE impact_tracks SET baseline_json = $1 WHERE id = $2 AND user_id = $3`, [JSON.stringify(p.baseline), id, userId]);
}

export async function deleteImpactTrack(userId: number, id: number): Promise<void> {
  await ensureImpact();
  await exec(`DELETE FROM impact_tracks WHERE id = $1 AND user_id = $2`, [id, userId]);
}

/** Zamanlayıcı için: işi tamamlanmış, en az 3 gün geçmiş, 3'ten az ölçümü olan ve son ölçümü 3 günden eski takipler. */
export async function listDueImpactTracks(): Promise<(ImpactTrack & { userId: number })[]> {
  await ensureImpact();
  // Filtre SQL'de (eskiden ilk 200 satır alınıp JS'te süzülüyordu: hatalı eski takipler yenileri hiç ölçtürmüyordu).
  const rows = await many<any>(
    `SELECT * FROM impact_tracks
      WHERE done_at IS NOT NULL AND done_at < now() - interval '3 days'
        AND jsonb_array_length(checks_json::jsonb) < 3
        AND (jsonb_array_length(checks_json::jsonb) = 0 OR (checks_json::jsonb -> -1 ->> 'at')::timestamptz < now() - interval '3 days')
        AND COALESCE(last_attempt_at, 'epoch') < now() - interval '1 day'
      ORDER BY COALESCE(last_attempt_at, 'epoch'), id
      LIMIT 50`,
    []
  );
  return rows.map((r) => ({ ...rowToImpact(r), userId: r.user_id as number }));
}

export async function markImpactAttempt(id: number): Promise<void> {
  await ensureImpact();
  await exec(`UPDATE impact_tracks SET last_attempt_at = now() WHERE id = $1`, [id]);
}

// ---------------- GEO analist raporları (test başına bir kez üretilir, AI maliyeti tekrarlanmaz) ----------------

async function ensureGeoOpportunities() {
  await ensureSchema();
  await exec(`CREATE TABLE IF NOT EXISTS geo_opportunities (
    user_id INTEGER NOT NULL,
    brand_domain TEXT NOT NULL,
    run_at TEXT NOT NULL,
    report_json TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, brand_domain, run_at)
  )`, []);
}

export async function getGeoOpportunities<T>(userId: number, brandDomain: string, runAt: string): Promise<T | null> {
  await ensureGeoOpportunities();
  const row = await one<{ report_json: string }>(`SELECT report_json FROM geo_opportunities WHERE user_id = $1 AND brand_domain = $2 AND run_at = $3`, [userId, brandDomain, runAt]);
  return row ? (JSON.parse(row.report_json) as T) : null;
}

export async function saveGeoOpportunities(userId: number, brandDomain: string, runAt: string, report: unknown): Promise<void> {
  await ensureGeoOpportunities();
  await exec(
    `INSERT INTO geo_opportunities (user_id, brand_domain, run_at, report_json) VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id, brand_domain, run_at) DO UPDATE SET report_json = EXCLUDED.report_json, created_at = now()`,
    [userId, brandDomain, runAt, JSON.stringify(report)]
  );
}

/** "Ne değişti" için kıyas testi: en az 6 gün önceki en yeni test; yoksa bundan önceki son test. */
export async function getGeoRunForCompare(userId: number, brandDomain: string, beforeIso: string, country = "TR"): Promise<{ createdAt: string; runs: GeoRunResult[] } | null> {
  await ensureSchema();
  // Aynı ülkede ölçülmüş test ile karşılaştırılır (eski kayıtlar = TR).
  const row = await one<any>(
    `SELECT created_at, runs_json FROM geo_runs
      WHERE user_id = $1 AND brand_domain = $2 AND runs_json IS NOT NULL AND created_at < $3::timestamptz AND COALESCE(country, 'TR') = $4
      ORDER BY (created_at <= $3::timestamptz - interval '6 days') DESC, created_at DESC LIMIT 1`,
    [userId, brandDomain, beforeIso, country]
  );
  return row ? { createdAt: toIso(row.created_at), runs: withTopics(JSON.parse(row.runs_json || "[]")) } : null;
}

// ---------------- GEO iş takibi (öncelikli işler: yapılıyor / yapıldı) ----------------

async function ensureActionItems() {
  await ensureSchema();
  await exec(`CREATE TABLE IF NOT EXISTS geo_action_items (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    brand_domain TEXT NOT NULL,
    key TEXT NOT NULL,
    title TEXT NOT NULL,
    why TEXT NOT NULL DEFAULT '',
    impact TEXT NOT NULL DEFAULT 'orta',
    effort TEXT NOT NULL DEFAULT 'orta',
    status TEXT NOT NULL DEFAULT 'open',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    done_at TIMESTAMPTZ,
    done_visibility REAL,
    UNIQUE (user_id, brand_domain, key)
  )`, []);
}

const rowToAction = (r: any): ActionItem => ({
  id: r.id,
  domain: r.brand_domain,
  key: r.key,
  title: r.title,
  why: r.why,
  impact: r.impact,
  effort: r.effort,
  status: r.status,
  createdAt: toIso(r.created_at),
  doneAt: r.done_at ? toIso(r.done_at) : null,
  doneVisibility: r.done_visibility == null ? null : Number(r.done_visibility),
});

/** AI özetinin işlerini listeye ekler; aynı iş (anahtar) varsa durumuna dokunmaz, metni günceller. */
export async function upsertActionItems(userId: number, domain: string, actions: { title: string; why: string; impact: string; effort: string; key: string }[]): Promise<void> {
  await ensureActionItems();
  for (const a of actions)
    await exec(
      `INSERT INTO geo_action_items (user_id, brand_domain, key, title, why, impact, effort) VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (user_id, brand_domain, key) DO UPDATE SET title = EXCLUDED.title, why = EXCLUDED.why, impact = EXCLUDED.impact, effort = EXCLUDED.effort`,
      [userId, domain, a.key, a.title, a.why, a.impact, a.effort]
    );
}

export async function listActionItems(userId: number, domain: string): Promise<ActionItem[]> {
  await ensureActionItems();
  return (await many<any>(`SELECT * FROM geo_action_items WHERE user_id = $1 AND brand_domain = $2 ORDER BY created_at DESC LIMIT 200`, [userId, domain])).map(rowToAction);
}

/** Durum değiştir; "yapıldı"da o anki görünürlük ve tarih kaydedilir, geri alınınca silinir. */
export async function setActionStatus(userId: number, id: number, status: ActionStatus, visibilityNow: number | null): Promise<ActionItem | null> {
  await ensureActionItems();
  const row = await one<any>(
    `UPDATE geo_action_items SET status = $3,
       done_at = CASE WHEN $3 = 'done' THEN now() ELSE NULL END,
       done_visibility = CASE WHEN $3 = 'done' THEN $4::real ELSE NULL END
     WHERE id = $1 AND user_id = $2 RETURNING *`,
    [id, userId, status, visibilityNow]
  );
  return row ? rowToAction(row) : null;
}


// ---------------- Paylaşılan rapor linkleri (girişsiz, süreli, iptal edilebilir) ----------------

export interface ShareLink {
  token: string;
  domain: string;
  kind: string;
  createdAt: string;
  expiresAt: string;
  /** Şifreli mi (hash dışarı verilmez). */
  locked: boolean;
  agency: string | null;
  whiteLabel: boolean;
  logo: string | null;
  color: string | null;
  /** Sabitlenmiş sürümün tarihi; null = canlı (her açılışta güncel). */
  frozenAt: string | null;
  /** Kaç kez açıldı (link sahibi ve önizleme botları sayılmaz) ve en son ne zaman. */
  views: number;
  lastViewedAt: string | null;
}
const rowToShare = (r: any): ShareLink => ({ token: r.token, domain: r.domain, kind: r.kind, createdAt: toIso(r.created_at), expiresAt: toIso(r.expires_at), locked: !!r.password_hash, agency: r.agency ?? null, whiteLabel: !!r.white_label, logo: r.logo ?? null, color: r.color ?? null, frozenAt: r.snapshot_at ? toIso(r.snapshot_at) : null, views: r.views ?? 0, lastViewedAt: r.last_viewed_at ? toIso(r.last_viewed_at) : null });
// snapshot büyük olabilir: yalnızca getShareSnapshot okur.
const SHARE_COLS = "token, user_id, domain, kind, created_at, expires_at, revoked_at, password_hash, agency, white_label, logo, color, snapshot_at, views, last_viewed_at";

export async function createShareLink(userId: number, domain: string, days: number, kind: "rapor" | "aylik" | "satis" | "itibar" | "yazi" = "rapor", opts: { passwordHash?: string | null; agency?: string | null; whiteLabel?: boolean; logo?: string | null; color?: string | null } = {}): Promise<ShareLink> {
  await ensureSchema();
  const token = (await import("node:crypto")).randomBytes(24).toString("base64url");
  const row = await one<any>(
    `INSERT INTO share_links (token, user_id, domain, kind, expires_at, password_hash, agency, white_label, logo, color) VALUES ($1, $2, $3, $4, now() + ($5 || ' days')::interval, $6, $7, $8, $9, $10) RETURNING ${SHARE_COLS}`,
    [token, userId, domain, kind, String(days), opts.passwordHash ?? null, opts.agency ?? null, !!opts.whiteLabel, opts.logo ?? null, opts.color ?? null],
  );
  return rowToShare(row);
}

/** Müşterinin yazı kararı (onay / değişiklik isteği). Son karar geçerli; yalnız geçerli linkte. */
export async function recordShareApproval(token: string, decision: "onay" | "degisiklik", note: string | null): Promise<boolean> {
  await ensureSchema();
  const r = await one<any>(`UPDATE share_links SET approval = $2, approval_note = $3, approval_at = now() WHERE token = $1 AND kind = 'yazi' AND revoked_at IS NULL AND expires_at > now() RETURNING user_id, snapshot->>'draftId' AS draft_id`, [token, decision, note]);
  if (!r) return false;
  // Müşteri kararı içerik takvimindeki onaya da yansır: onay → onaylı, değişiklik isteği → onay kalkar (yazı hazır değil).
  await exec(`UPDATE content_drafts SET approved_at = ${decision === "onay" ? "COALESCE(approved_at, now())" : "NULL"} WHERE id = $1 AND user_id = $2`, [Number(r.draft_id), r.user_id]);
  return true;
}

/** Yazının en son onay linki ve müşterinin kararı (editördeki durum). */
export async function draftShareStatus(userId: number, draftId: number): Promise<{ token: string; views: number; approval: string | null; approvalNote: string | null; approvalAt: string | null; expiresAt: string } | null> {
  await ensureSchema();
  const r = await one<any>(`SELECT token, views, approval, approval_note, approval_at, expires_at FROM share_links WHERE user_id = $1 AND kind = 'yazi' AND snapshot->>'draftId' = $2 AND revoked_at IS NULL AND expires_at > now() ORDER BY created_at DESC LIMIT 1`, [userId, String(draftId)]);
  return r ? { token: r.token, views: r.views ?? 0, approval: r.approval ?? null, approvalNote: r.approval_note ?? null, approvalAt: r.approval_at ? toIso(r.approval_at) : null, expiresAt: toIso(r.expires_at) } : null;
}

/** Her yazının en son onay linkindeki müşteri durumu (Yazılar listesi). `fresh` = son bakıştan sonra yanıt geldi. */
export async function draftApprovals(userId: number): Promise<Record<number, { approval: string | null; views: number; fresh: boolean }>> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT DISTINCT ON (s.snapshot->>'draftId') s.snapshot->>'draftId' AS draft_id, s.approval, s.views,
            s.approval_at > COALESCE(u.approvals_seen_at, '-infinity') AS fresh
       FROM share_links s JOIN users u ON u.id = s.user_id
      WHERE s.user_id = $1 AND s.kind = 'yazi' AND s.revoked_at IS NULL AND s.expires_at > now()
      ORDER BY s.snapshot->>'draftId', s.created_at DESC`,
    [userId],
  );
  return Object.fromEntries(rows.map((r) => [Number(r.draft_id), { approval: r.approval ?? null, views: r.views ?? 0, fresh: !!r.fresh }]));
}

/** Son bakıştan sonra müşterinin yanıt verdiği yazı sayısı (üst bardaki bildirim). */
export async function countFreshApprovals(userId: number): Promise<number> {
  await ensureSchema();
  const r = await one<any>(
    `SELECT count(*)::int AS n FROM share_links s JOIN users u ON u.id = s.user_id
      WHERE s.user_id = $1 AND s.kind = 'yazi' AND s.revoked_at IS NULL AND s.approval_at > COALESCE(u.approvals_seen_at, '-infinity')`,
    [userId],
  );
  return r?.n ?? 0;
}

/** Takvimden siteye kendiliğinden taslak olarak gönderildi (üst bar bildirimi için). */
export async function markDraftAutoSent(userId: number, id: number): Promise<void> {
  await exec(`UPDATE content_drafts SET auto_sent_at = now() WHERE id = $1 AND user_id = $2`, [id, userId]);
}

/** Yazılar listesine son bakıştan sonra siteye kendiliğinden gönderilen yazı sayısı. */
export async function countFreshAutoDrafts(userId: number): Promise<number> {
  await ensureSchema();
  const r = await one<any>(
    `SELECT count(*)::int AS n FROM content_drafts d JOIN users u ON u.id = d.user_id WHERE d.user_id = $1 AND d.auto_sent_at > COALESCE(u.approvals_seen_at, '-infinity')`,
    [userId],
  );
  return r?.n ?? 0;
}

/** Yazılar listesi görüldü: müşteri yanıtları ve otomatik gönderilen taslaklar bildirimden düşer. */
export async function markApprovalsSeen(userId: number): Promise<void> {
  await ensureSchema();
  await exec(`UPDATE users SET approvals_seen_at = now() WHERE id = $1`, [userId]);
}

export async function recordShareView(token: string): Promise<void> {
  await exec(`UPDATE share_links SET views = views + 1, last_viewed_at = now() WHERE token = $1`, [token]);
}

/** Rapordaki Ara/WhatsApp/E-posta düğmesine tıklama (yalnız geçerli linkte sayılır). */
export async function recordShareContact(token: string): Promise<void> {
  await ensureSchema();
  await exec(`UPDATE share_links SET contact_clicks = contact_clicks + 1, last_viewed_at = now() WHERE token = $1 AND revoked_at IS NULL AND expires_at > now()`, [token]);
}

/** Geçerli (iptal edilmemiş, süresi dolmamış) link; yoksa null. Geçerlilik kuralı lib/share-link.ts'te (testli). */
export async function getShareLink(token: string): Promise<(ShareLink & { userId: number; passwordHash: string | null }) | null> {
  await ensureSchema();
  const row = await one<any>(`SELECT ${SHARE_COLS} FROM share_links WHERE token = $1`, [token]);
  return row && isShareLinkValid({ revokedAt: row.revoked_at ? toIso(row.revoked_at) : null, expiresAt: toIso(row.expires_at) }) ? { ...rowToShare(row), userId: row.user_id, passwordHash: row.password_hash ?? null } : null;
}

export async function listShareLinks(userId: number, domain: string, kind: string): Promise<ShareLink[]> {
  await ensureSchema();
  return (await many<any>(`SELECT ${SHARE_COLS} FROM share_links WHERE user_id = $1 AND domain = $2 AND kind = $3 AND revoked_at IS NULL AND expires_at > now() ORDER BY created_at DESC`, [userId, domain, kind])).map((r) => ({ ...rowToShare(r), logo: null }));
}

const OPEN_KINDS = ["satis", "itibar"];

/** Satış/itibar linklerinin açılma özeti: gönderilen link sayısı ve açılanlar (son açılan üstte, en fazla 50; `fresh` = en son bakıştan sonra açıldı). İptal edilenler sayılmaz. */
export async function shareOpens(userId: number): Promise<{ sent: number; opened: { token: string; kind: string; domain: string; name: string | null; views: number; contactClicks: number; lastViewedAt: string; fresh: boolean }[] }> {
  await ensureSchema();
  const sent = await one<any>(`SELECT count(*)::int AS n FROM share_links WHERE user_id = $1 AND kind = ANY($2) AND revoked_at IS NULL`, [userId, OPEN_KINDS]);
  const rows = await many<any>(
    `SELECT s.token, s.kind, s.domain, COALESCE(s.snapshot->'report'->'firm'->>'name', s.snapshot->'brand'->>'name') AS name, s.views, s.contact_clicks, s.last_viewed_at,
            s.last_viewed_at > COALESCE(u.share_opens_seen_at, '-infinity') AS fresh
       FROM share_links s JOIN users u ON u.id = s.user_id
      WHERE s.user_id = $1 AND s.kind = ANY($2) AND s.revoked_at IS NULL AND s.views > 0 ORDER BY s.last_viewed_at DESC NULLS LAST LIMIT 50`,
    [userId, OPEN_KINDS],
  );
  return { sent: sent?.n ?? 0, opened: rows.map((r) => ({ token: r.token, kind: r.kind, domain: r.domain, name: r.name ?? null, views: r.views, contactClicks: r.contact_clicks ?? 0, lastViewedAt: toIso(r.last_viewed_at), fresh: !!r.fresh })) };
}

/** Kullanıcının en son bakışından sonra açılan satış/itibar linki sayısı (üst bardaki bildirim). */
export async function countFreshShareOpens(userId: number): Promise<number> {
  await ensureSchema();
  const r = await one<any>(
    `SELECT count(*)::int AS n FROM share_links s JOIN users u ON u.id = s.user_id
      WHERE s.user_id = $1 AND s.kind = ANY($2) AND s.revoked_at IS NULL AND s.last_viewed_at > COALESCE(u.share_opens_seen_at, '-infinity')`,
    [userId, OPEN_KINDS],
  );
  return r?.n ?? 0;
}

export async function markShareOpensSeen(userId: number): Promise<void> {
  await ensureSchema();
  await exec(`UPDATE users SET share_opens_seen_at = now() WHERE id = $1`, [userId]);
}

/** Sabit sürümü yazar (null = canlıya döner). Sahibi dışında kimse yazamaz. */
export async function setShareSnapshot(userId: number, token: string, snapshot: Record<string, unknown> | null): Promise<boolean> {
  await ensureSchema();
  const r = await one<any>(
    `UPDATE share_links SET snapshot = $3::jsonb, snapshot_at = CASE WHEN $3::jsonb IS NULL THEN NULL ELSE now() END WHERE token = $1 AND user_id = $2 AND revoked_at IS NULL RETURNING token`,
    [token, userId, snapshot === null ? null : JSON.stringify(snapshot)],
  );
  return !!r;
}

export async function getShareSnapshot(token: string): Promise<Record<string, unknown> | null> {
  await ensureSchema();
  return (await one<any>(`SELECT snapshot FROM share_links WHERE token = $1`, [token]))?.snapshot ?? null;
}

/** Kalıcı hız limiti sayacı (yeniden başlatmada sıfırlanmaz): pencere dolmuşsa 1'den başlar. Atomik. */
export async function hitRateLimit(key: string, windowMs: number): Promise<{ count: number; resetAt: number }> {
  await ensureSchema();
  const row = await one<{ count: number; reset_at: Date }>(
    `INSERT INTO rate_limits (key, count, reset_at) VALUES ($1, 1, now() + ($2 || ' milliseconds')::interval)
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN rate_limits.reset_at <= now() THEN 1 ELSE rate_limits.count + 1 END,
       reset_at = CASE WHEN rate_limits.reset_at <= now() THEN EXCLUDED.reset_at ELSE rate_limits.reset_at END
     RETURNING count, reset_at`,
    [key, String(windowMs)],
  );
  if (Math.random() < 0.01) await exec(`DELETE FROM rate_limits WHERE reset_at < now()`).catch(() => {}); // ara sıra temizlik
  return { count: row!.count, resetAt: new Date(row!.reset_at).getTime() };
}

// ---- Toplu satış taraması (lib/prospect-scan.ts) ----
export interface ProspectScan {
  id: number;
  title: string;
  country: string;
  questions: string[];
  firms: { name: string; domain: string; aliases?: string[] }[];
  runs: GeoRunResult[];
  createdAt: string;
  /** satis = toplu satış taraması, itibar = markanın itibar taraması (aynı yapı). */
  kind?: "satis" | "itibar";
}

export async function saveProspectScan(userId: number, scan: Omit<ProspectScan, "id" | "createdAt">): Promise<number> {
  await ensureSchema();
  const row = await one<{ id: number }>(
    `INSERT INTO prospect_scans (user_id, title, country, questions, firms, runs, kind) VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, $6::jsonb, $7) RETURNING id`,
    [userId, scan.title, scan.country, JSON.stringify(scan.questions), JSON.stringify(scan.firms), JSON.stringify(scan.runs), scan.kind ?? "satis"],
  );
  return row!.id;
}

const rowToScan = (r: any): ProspectScan => ({ kind: r.kind, id: r.id, title: r.title, country: r.country, questions: r.questions, firms: r.firms, runs: r.runs ?? [], createdAt: toIso(r.created_at) });

/** Son taramalar (cevap metinleri olmadan). */
export async function listProspectScans(userId: number, kind: "satis" | "itibar" = "satis"): Promise<ProspectScan[]> {
  await ensureSchema();
  return (await many<any>(`SELECT id, title, country, questions, firms, created_at FROM prospect_scans WHERE user_id = $1 AND kind = $2 ORDER BY created_at DESC LIMIT 30`, [userId, kind])).map(rowToScan);
}

export async function getProspectScan(userId: number, id: number): Promise<ProspectScan | null> {
  await ensureSchema();
  const r = await one<any>(`SELECT * FROM prospect_scans WHERE id = $1 AND user_id = $2`, [id, userId]);
  return r ? rowToScan(r) : null;
}

export async function deleteProspectScan(userId: number, id: number): Promise<void> {
  await ensureSchema();
  await exec(`DELETE FROM prospect_scans WHERE id = $1 AND user_id = $2`, [id, userId]);
}

export async function revokeShareLink(userId: number, token: string): Promise<void> {
  await ensureSchema();
  await exec(`UPDATE share_links SET revoked_at = now() WHERE token = $1 AND user_id = $2`, [token, userId]);
}


// ---- Google AI Özeti (DataForSEO) ----
let aioReady: Promise<void> | null = null;
function ensureAio() {
  return (aioReady ??= (async () => {
    await ensureSchema();
    // Ortak önbellek: aynı kelime + konum + hafta bir kez çekilir, bütün hesaplar kullanır.
    await exec(`CREATE TABLE IF NOT EXISTS aio_serp_cache (key TEXT PRIMARY KEY, result_json TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`, []);
    await exec(`CREATE TABLE IF NOT EXISTS aio_results (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      brand_domain TEXT NOT NULL,
      keyword TEXT NOT NULL,
      result_json TEXT NOT NULL,
      checked_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`, []);
    await exec(`CREATE INDEX IF NOT EXISTS aio_results_user_domain ON aio_results (user_id, brand_domain, checked_at DESC)`, []);
  })().catch((e) => {
    aioReady = null;
    throw e;
  }));
}

export async function getAioCache<T>(key: string, maxHours: number): Promise<T | null> {
  await ensureAio();
  const r = await one<any>(`SELECT result_json FROM aio_serp_cache WHERE key = $1 AND created_at > now() - ($2 || ' hours')::interval`, [key, String(maxHours)]);
  return r ? (JSON.parse(r.result_json) as T) : null;
}

export async function setAioCache(key: string, value: unknown): Promise<void> {
  await ensureAio();
  await exec(`INSERT INTO aio_serp_cache (key, result_json) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET result_json = EXCLUDED.result_json, created_at = now()`, [key, JSON.stringify(value)]);
}

export async function saveAioResult(userId: number, domain: string, keyword: string, result: unknown): Promise<void> {
  await ensureAio();
  await exec(`INSERT INTO aio_results (user_id, brand_domain, keyword, result_json) VALUES ($1, $2, $3, $4)`, [userId, domain, keyword, JSON.stringify(result)]);
}

/** Her kelimenin son sonucu ve bir önceki (değişim için). */
export async function listAioResults<T>(userId: number, domain: string): Promise<{ keyword: string; latest: T; previous: T | null }[]> {
  await ensureAio();
  const rows = await many<any>(
    `SELECT keyword, result_json, rn FROM (
       SELECT keyword, result_json, ROW_NUMBER() OVER (PARTITION BY keyword ORDER BY checked_at DESC) rn
       FROM aio_results WHERE user_id = $1 AND brand_domain = $2
     ) t WHERE rn <= 2 ORDER BY keyword, rn`,
    [userId, domain]
  );
  const out = new Map<string, { keyword: string; latest: T; previous: T | null }>();
  for (const r of rows) {
    const v = JSON.parse(r.result_json) as T;
    if (Number(r.rn) === 1) out.set(r.keyword, { keyword: r.keyword, latest: v, previous: null });
    else if (out.has(r.keyword)) out.get(r.keyword)!.previous = v;
  }
  return [...out.values()];
}

/** Motorun son canlı çağrı hatası (kredi bitti, anahtar geçersiz…): sahip üst çubukta görsün. null = son çağrı başarılı. */
export async function setEngineError(engine: string, message: string | null): Promise<void> {
  await ensureSchema();
  if (message) await exec(`INSERT INTO _meta (k, v) VALUES ($1, $2) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v`, [`engine_error:${engine}`, JSON.stringify({ message, at: new Date().toISOString() })]);
  else await exec(`DELETE FROM _meta WHERE k = $1`, [`engine_error:${engine}`]);
}

export async function listEngineErrors(): Promise<{ engine: string; message: string; at: string }[]> {
  await ensureSchema();
  const rows = await many<{ k: string; v: string }>(`SELECT k, v FROM _meta WHERE k LIKE 'engine_error:%'`);
  return rows.map((r) => ({ engine: r.k.slice(13), ...JSON.parse(r.v) }));
}

/** Sahip paneli: kayıtlı kullanıcılar (misafir ve sahip hesabı hariç), proje sayısı ve bu ayki AI sorgusu. */
/** ?ref= kaynaklı olay sayacı (ör. ücretsiz test), aylık. */
export async function bumpRefEvent(ref: string, event: string): Promise<void> {
  await ensureSchema();
  await exec(`INSERT INTO ref_events (ref, event, period, count) VALUES ($1, $2, $3, 1) ON CONFLICT (ref, event, period) DO UPDATE SET count = ref_events.count + 1`, [ref, event, currentUsagePeriod()]);
}

export async function listRefEvents(): Promise<{ ref: string; event: string; count: number }[]> {
  await ensureSchema();
  return (await many<any>(`SELECT ref, event, count FROM ref_events WHERE period = $1 ORDER BY count DESC LIMIT 100`, [currentUsagePeriod()])).map((r) => ({ ref: r.ref, event: r.event, count: Number(r.count) }));
}

export async function setSignupRef(userId: number, ref: string): Promise<void> {
  await ensureSchema();
  await exec(`UPDATE users SET signup_ref = $2 WHERE id = $1 AND signup_ref IS NULL`, [userId, ref]);
}

export async function listUsersForAdmin(): Promise<{ id: number; email: string; name: string | null; plan: string; createdAt: string; projects: number; queries: number; ref: string | null }[]> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT u.id, u.email, u.name, COALESCE(u.plan, 'free') AS plan, u.created_at, u.signup_ref,
       (SELECT count(*) FROM clients c WHERE c.user_id = u.id) AS projects,
       COALESCE((SELECT count FROM usage_counters x WHERE x.user_id = u.id AND x.period = $1 AND x.metric = 'engineQueries'), 0) AS queries
     FROM users u WHERE u.email NOT LIKE '%@guest.epicsem.local' AND u.email <> 'demo@epicsem.local' ORDER BY u.created_at DESC LIMIT 500`,
    [currentUsagePeriod()]
  );
  return rows.map((r) => ({ id: r.id, email: r.email, name: r.name, plan: r.plan, createdAt: toIso(r.created_at), projects: Number(r.projects), queries: Number(r.queries), ref: r.signup_ref ?? null }));
}

/** Şifre değişir ve kullanıcının bütün oturumları kapanır. */
export async function setUserPassword(userId: number, passwordHash: string): Promise<void> {
  await ensureSchema();
  await exec(`UPDATE users SET password_hash = $1 WHERE id = $2`, [passwordHash, userId]);
  await exec(`DELETE FROM sessions WHERE user_id = $1`, [userId]);
}

/** Tek kullanımlık şifre sıfırlama: _meta'da yalnızca token'ın özeti tutulur. */
export async function saveResetToken(tokenHash: string, userId: number, expiresAt: number): Promise<void> {
  await ensureSchema();
  await exec(`INSERT INTO _meta (k, v) VALUES ($1, $2) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v`, [`reset:${tokenHash}`, JSON.stringify({ userId, expiresAt })]);
}

export async function takeResetToken(tokenHash: string): Promise<{ userId: number; expiresAt: number } | null> {
  await ensureSchema();
  const row = await one<{ v: string }>(`DELETE FROM _meta WHERE k = $1 RETURNING v`, [`reset:${tokenHash}`]);
  return row ? JSON.parse(row.v) : null;
}

/** Misafir kayıt olunca aynı hesap kayıtlı hesaba döner: proje, test ve kullanım aynen kalır; deneme süresi (created_at) sıfırlanmaz. */
export async function claimGuestUser(guestId: number, email: string, passwordHash: string, name: string | null): Promise<UserRow | null> {
  await ensureSchema();
  const row = await one<any>(
    `UPDATE users SET email = $1, password_hash = $2, name = $3, plan = 'free' WHERE id = $4 AND email LIKE '%@guest.epicsem.local' RETURNING *`,
    [email, passwordHash, name, guestId]
  );
  return row ? rowToUser(row) : null;
}

/**
 * Hesabı ve ona bağlı bütün veriyi kalıcı siler (gizlilik sayfasındaki söz). user_id taşıyan her tablo şemadan bulunur,
 * yeni tablo eklendiğinde de kapsanır; yabancı anahtar sırası için birkaç tur denenir.
 */
export async function deleteUserData(userId: number): Promise<void> {
  await ensureSchema();
  await exec(`DELETE FROM monitor_checks WHERE monitored_page_id IN (SELECT id FROM monitored_pages WHERE user_id = $1)`, [userId]);
  await exec(`DELETE FROM alerts WHERE monitored_page_id IN (SELECT id FROM monitored_pages WHERE user_id = $1)`, [userId]);
  let tables = (await many<{ table_name: string }>(`SELECT DISTINCT table_name FROM information_schema.columns WHERE table_schema = current_schema() AND column_name = 'user_id' AND table_name <> 'users'`, [])).map((r) => r.table_name);
  for (let pass = 0; pass < 5 && tables.length; pass++) {
    const failed: string[] = [];
    for (const t of tables) await exec(`DELETE FROM "${t.replace(/"/g, "")}" WHERE user_id = $1`, [userId]).catch(() => failed.push(t));
    tables = failed;
  }
  if (tables.length) throw new Error(`Silinemeyen tablolar: ${tables.join(", ")}`);
  await exec(`DELETE FROM users WHERE id = $1`, [userId]);
}

// ---- Site taraması: sorun durumu (çözüldü / ertelendi) ----
let issueStateReady: Promise<void> | null = null;
function ensureIssueStates() {
  return (issueStateReady ??= (async () => {
    await ensureSchema();
    await exec(`CREATE TABLE IF NOT EXISTS site_issue_states (
      user_id INTEGER NOT NULL REFERENCES users(id),
      site TEXT NOT NULL,
      code TEXT NOT NULL,
      status TEXT NOT NULL,
      until TIMESTAMPTZ,
      marked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, site, code)
    )`, []);
  })().catch((e) => {
    issueStateReady = null;
    throw e;
  }));
}

export async function listIssueStates(userId: number, site: string): Promise<{ code: string; status: "resolved" | "paused"; until: string | null; markedAt: string }[]> {
  await ensureIssueStates();
  const rows = await many<any>(`SELECT code, status, until, marked_at FROM site_issue_states WHERE user_id = $1 AND site = $2`, [userId, site]);
  return rows.map((r) => ({ code: r.code, status: r.status, until: r.until ? toIso(r.until) : null, markedAt: toIso(r.marked_at) }));
}

/** status null: durumu kaldırır (sorun yeniden "açık"). */
export async function setIssueState(userId: number, site: string, code: string, status: "resolved" | "paused" | null, until: Date | null = null): Promise<void> {
  await ensureIssueStates();
  if (!status) {
    await exec(`DELETE FROM site_issue_states WHERE user_id = $1 AND site = $2 AND code = $3`, [userId, site, code]);
    return;
  }
  await exec(
    `INSERT INTO site_issue_states (user_id, site, code, status, until, marked_at) VALUES ($1, $2, $3, $4, $5, now())
     ON CONFLICT (user_id, site, code) DO UPDATE SET status = EXCLUDED.status, until = EXCLUDED.until, marked_at = now()`,
    [userId, site, code, status, until],
  );
}

/** Kendi sayfalarının AI alıntıları için: son N günün GEO koşularındaki ham cevaplar. */
export async function listGeoRunsJson(userId: number, brandDomain: string, days = 60): Promise<{ createdAt: string; demo: boolean; runs: GeoRunResult[] }[]> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT created_at, demo_mode, runs_json FROM geo_runs
      WHERE user_id = $1 AND brand_domain = $2 AND runs_json IS NOT NULL AND created_at >= now() - ($3 || ' days')::interval
      ORDER BY id DESC LIMIT 200`,
    [userId, brandDomain, String(days)],
  );
  const out: { createdAt: string; demo: boolean; runs: GeoRunResult[] }[] = [];
  for (const r of rows) {
    try {
      out.push({ createdAt: toIso(r.created_at), demo: !!r.demo_mode, runs: JSON.parse(r.runs_json) });
    } catch {
      /* bozuk kayıt atlanır */
    }
  }
  return out;
}

/**
 * Haftalık otomatik site taraması: kullanıcının daha önce taradığı (CSV değil, Epicsem taraması) ve son taraması
 * 7-60 gün önce olan siteler. 60 günden eski taramalar terk edilmiş sayılır. Misafir hesaplar hariç.
 */
export async function listDueSiteCrawls(limit = 3): Promise<{ userId: number; host: string; pages: number }[]> {
  await ensureSchema();
  const rows = await many<any>(
    `SELECT * FROM (
       SELECT DISTINCT ON (r.user_id, h) r.user_id, h, r.row_count, r.created_at
         FROM (SELECT *, replace(filename, ' (kısmi)', '') AS h FROM import_runs) r
         JOIN users u ON u.id = r.user_id AND u.email NOT LIKE '%@guest.epicsem.local'
        WHERE h ~ '^[a-z0-9.-]+\\.[a-z]{2,}$' AND h !~ '\\.(csv|xlsx?)$'
        ORDER BY r.user_id, h, r.id DESC
     ) last
     WHERE created_at < now() - interval '7 days' AND created_at > now() - interval '60 days'
     ORDER BY created_at LIMIT $1`,
    [limit],
  );
  return rows.map((r) => ({ userId: Number(r.user_id), host: String(r.h), pages: Math.min(150, Math.max(50, Number(r.row_count) || 50)) }));
}

/** Atıf modeli eğitim örnekleri (lib/citation-samples.ts): motorun bulduğu sayfa, kaynak gösterildi mi, sayfa özellikleri. */
let citationReady: Promise<void> | null = null;
function ensureCitationSamples() {
  return (citationReady ??= (async () => {
    await ensureSchema();
    await exec(`CREATE TABLE IF NOT EXISTS citation_samples (
      id SERIAL PRIMARY KEY,
      engine TEXT NOT NULL,
      prompt TEXT NOT NULL,
      url TEXT NOT NULL,
      cited BOOLEAN NOT NULL,
      features_json TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`, []);
    await exec(`CREATE INDEX IF NOT EXISTS citation_samples_pending ON citation_samples (id) WHERE features_json IS NULL`, []);
  })().catch((e) => {
    citationReady = null;
    throw e;
  }));
}

export async function insertCitationSamples(engine: string, prompt: string, rows: { url: string; cited: boolean }[]): Promise<void> {
  if (!rows.length) return;
  await ensureCitationSamples();
  const vals = rows.map((_, i) => `($1, $2, $${i * 2 + 3}, $${i * 2 + 4})`).join(", ");
  await exec(`INSERT INTO citation_samples (engine, prompt, url, cited) VALUES ${vals}`, [engine, prompt.slice(0, 500), ...rows.flatMap((r) => [r.url, r.cited])]);
}

export async function pendingCitationSamples(limit: number): Promise<{ id: number; prompt: string; url: string }[]> {
  await ensureCitationSamples();
  return many<any>(`SELECT id, prompt, url FROM citation_samples WHERE features_json IS NULL ORDER BY id DESC LIMIT $1`, [limit]);
}

/** Okunamayan sayfa {"error":…} ile işaretlenir; tekrar denenmez, dışa aktarmada atlanır. */
export async function setCitationFeatures(id: number, features: Record<string, number> | { error: string }): Promise<void> {
  await ensureCitationSamples();
  await exec(`UPDATE citation_samples SET features_json = $2 WHERE id = $1`, [id, JSON.stringify(features)]);
}

export async function citationSampleStats(): Promise<{ total: number; ready: number; cited: number; pending: number }> {
  await ensureCitationSamples();
  const r = await one<any>(`SELECT count(*)::int AS total,
    count(*) FILTER (WHERE features_json IS NOT NULL AND features_json NOT LIKE '{"error"%')::int AS ready,
    count(*) FILTER (WHERE cited AND features_json IS NOT NULL AND features_json NOT LIKE '{"error"%')::int AS cited,
    count(*) FILTER (WHERE features_json IS NULL)::int AS pending FROM citation_samples`, []);
  return { total: r?.total ?? 0, ready: r?.ready ?? 0, cited: r?.cited ?? 0, pending: r?.pending ?? 0 };
}

/** Özelliği çıkmış örnekler (dışa aktarma). shortcut: hepsi belleğe alınır; ~100 bin satırı geçince akışla (cursor) yaz. */
export async function readyCitationSamples(): Promise<{ id: number; engine: string; prompt: string; url: string; cited: boolean; createdAt: string; features: Record<string, number> }[]> {
  await ensureCitationSamples();
  const rows = await many<any>(`SELECT id, engine, prompt, url, cited, created_at, features_json FROM citation_samples WHERE features_json IS NOT NULL AND features_json NOT LIKE '{"error"%' ORDER BY id`, []);
  return rows.map((r) => ({ id: r.id, engine: r.engine, prompt: r.prompt, url: r.url, cited: r.cited, createdAt: new Date(r.created_at).toISOString(), features: JSON.parse(r.features_json) }));
}

/** Kendi dil modelimizi eğitmek için gerçek (demo olmayan) motor cevapları: soru → cevap. */
export async function llmTrainingRows(): Promise<{ engine: string; prompt: string; answer: string; createdAt: string }[]> {
  await ensureSchema();
  // shortcut: tüm geçmiş belleğe alınır; binlerce ölçümü geçince sayfalı akışa çevir.
  const rows = await many<any>(`SELECT runs_json, created_at FROM geo_runs WHERE demo_mode = 0 AND runs_json IS NOT NULL ORDER BY id`, []);
  await ensureAio();
  // Google AI Özeti: kelime → özet metni (önbellek anahtarı "kelime|konum|dil|cihaz|hafta").
  const aio = (await many<any>(`SELECT key, result_json, created_at FROM aio_serp_cache ORDER BY created_at`, []))
    .map((r) => ({ engine: "google_aio", prompt: String(r.key).split("|")[0], answer: (JSON.parse(r.result_json)?.aioText as string) ?? "", createdAt: new Date(r.created_at).toISOString() }))
    .filter((r) => r.answer.trim());
  return aio.concat(...rows.map((r) =>
    (JSON.parse(r.runs_json || "[]") as { engine: string; promptText: string; responseText: string }[])
      .filter((x) => x.responseText?.trim())
      .map((x) => ({ engine: x.engine, prompt: x.promptText, answer: x.responseText, createdAt: new Date(r.created_at).toISOString() }))
  ));
}
