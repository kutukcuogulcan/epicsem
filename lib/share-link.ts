/** Paylaşım linki yalnızca iptal edilmemişse ve süresi dolmamışsa açılır (girişsiz erişimin tek kapısı). */
export function isShareLinkValid(link: { revokedAt: string | null; expiresAt: string }, now: Date = new Date()): boolean {
  const exp = new Date(link.expiresAt).getTime();
  return !link.revokedAt && Number.isFinite(exp) && exp > now.getTime();
}
