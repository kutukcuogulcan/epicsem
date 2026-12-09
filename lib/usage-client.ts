/** /api/usage'ı aynı anda isteyen bileşenler (üst çubuk + sayaçlar) tek isteği paylaşır. */
let inflight: Promise<any> | null = null;

export function fetchUsage(): Promise<any> {
  inflight ??= fetch("/api/usage")
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)
    .finally(() => setTimeout(() => (inflight = null), 1000));
  return inflight;
}
