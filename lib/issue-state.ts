/** Site taraması sorunlarının kullanıcı durumu. Sorun bu taramada çıktıysa ne görüneceğine karar verir. */
export interface IssueState {
  code: string;
  status: "resolved" | "paused";
  until: string | null;
  markedAt: string;
}

export type IssueView = "open" | "reopened" | "resolved" | "paused";

/**
 * resolved: işaretlendikten SONRA yapılmış tarama sorunu hâlâ buluyorsa "reopened"; tarama işaretten eskiyse doğrulama bekler.
 * paused: süre dolana kadar gizli, sonra yeniden açık.
 */
export function issueView(state: IssueState | undefined, crawledAt: string, now = Date.now()): IssueView {
  if (!state) return "open";
  if (state.status === "paused") return state.until && new Date(state.until).getTime() > now ? "paused" : "open";
  return new Date(crawledAt).getTime() > new Date(state.markedAt).getTime() ? "reopened" : "resolved";
}

/** Aynı sorunu taşıyan bütün sayfalar için kodlama asistanına yapıştırılacak tek görev. */
export function issueFixPrompt(p: { site: string; label: string; what?: string; steps?: string[]; pages: { url: string; note?: string | null }[] }): string {
  const max = 50;
  const lines = [
    `Site: ${p.site}`,
    `Sorun: ${p.label} (${p.pages.length} sayfa)`,
    p.what ? `Nedir: ${p.what}` : "",
    p.steps?.length ? `Nasıl çözülür:\n${p.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}` : "",
    `Etkilenen sayfalar:\n${p.pages.slice(0, max).map((x) => `- ${x.url}${x.note ? ` — ${x.note}` : ""}`).join("\n")}${p.pages.length > max ? `\n(+${p.pages.length - max} sayfa daha; aynı şablonu kullananları bul)` : ""}`,
    "Kurallar: bu sayfaları üreten şablonu/bileşeni bul ve sorunu orada bir kez düzelt; tasarımı değiştirme; sayfada olmayan bilgi, fiyat ya da iddia uydurma, bilinmeyeni TODO olarak bırak; commit'ten önce diff'i göster.",
  ];
  return lines.filter(Boolean).join("\n\n");
}
