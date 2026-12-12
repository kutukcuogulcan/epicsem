import { createSign } from "node:crypto";

/**
 * Google servis hesabı (GA4 Data API, Search Console API): GOOGLE_SERVICE_ACCOUNT_JSON ortam değişkenindeki
 * JSON anahtarla JWT imzalanır ve erişim jetonu alınır. Müşteri bu servis hesabının e-postasını kendi GA4 mülküne
 * ve Search Console sitesine "görüntüleyici" olarak ekler; OAuth onayı ve Google incelemesi gerekmez.
 */

interface ServiceAccount {
  client_email: string;
  private_key: string;
}

export function serviceAccount(): ServiceAccount | null {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  try {
    const j = JSON.parse(raw);
    return j.client_email && j.private_key ? { client_email: j.client_email, private_key: String(j.private_key).replace(/\\n/g, "\n") } : null;
  } catch {
    return null;
  }
}

const b64url = (s: string | Buffer) => Buffer.from(s).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

/** İmzalı JWT (RS256), Google'ın jwt-bearer akışı için. Saf: test edilebilir. */
export function signJwt(sa: ServiceAccount, scopes: string[], nowSec = Math.floor(Date.now() / 1000)): string {
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(JSON.stringify({ iss: sa.client_email, scope: scopes.join(" "), aud: "https://oauth2.googleapis.com/token", iat: nowSec, exp: nowSec + 3600 }));
  const sig = createSign("RSA-SHA256").update(`${head}.${claim}`).sign(sa.private_key);
  return `${head}.${claim}.${b64url(sig)}`;
}

const cache = new Map<string, { token: string; exp: number }>();

export async function googleAccessToken(scopes: string[]): Promise<string> {
  const sa = serviceAccount();
  if (!sa) throw new Error("Google servis hesabı tanımlı değil (GOOGLE_SERVICE_ACCOUNT_JSON).");
  const key = scopes.join(" ");
  const hit = cache.get(key);
  if (hit && hit.exp > Date.now() + 60_000) return hit.token;
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: signJwt(sa, scopes) }),
    signal: AbortSignal.timeout(15_000),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error(`Google kimlik doğrulama başarısız: ${j.error_description ?? j.error ?? `HTTP ${r.status}`}`);
  cache.set(key, { token: j.access_token, exp: Date.now() + (Number(j.expires_in) || 3600) * 1000 });
  return j.access_token;
}

/** GA4 Data API runReport (servis hesabıyla). */
export async function ga4(propertyId: string, body: unknown) {
  const token = await googleAccessToken(["https://www.googleapis.com/auth/analytics.readonly"]);
  const r = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  });
  const j = await r.json().catch(() => ({}));
  if (r.status === 403) throw new Error("Servis hesabı bu GA4 mülküne eklenmemiş (GA4 → Yönetici → Mülk erişim yönetimi → Görüntüleyici).");
  if (!r.ok) throw new Error(`GA4: ${j.error?.message ?? `HTTP ${r.status}`}`);
  return j;
}
