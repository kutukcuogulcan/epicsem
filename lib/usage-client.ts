/** /api/usage'ı aynı anda isteyen bileşenler (üst çubuk + sayaçlar) tek isteği paylaşır. */
let inflight: Promise<any> | null = null;

// Kullanım değişti: paylaşılan eski sonuç atılır. Modül yüklenirken eklendiği için bileşenlerin dinleyicilerinden önce çalışır.
if (typeof window !== "undefined") window.addEventListener("epicsem:usage-changed", () => (inflight = null));

export function fetchUsage(): Promise<any> {
  inflight ??= fetch("/api/usage")
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)
    .finally(() => setTimeout(() => (inflight = null), 1000));
  return inflight;
}
