import type { ActionItem } from "./action-items.ts";

/**
 * Aylık müşteri raporu (ajansın müşterisine gönderdiği "puan, sonuçlar, ne yaptık, sırada ne var"):
 * dönemdeki testlerden görünürlük trendi, dönemde "yapıldı" işaretlenen işler, yayımlanan yazılar
 * ve açık işler. Saf: veriyi API toplar, burada yalnızca dönem süzülür ve sıralanır.
 */
export interface MonthlyInput {
  now: string;
  days: number;
  /** Testler (eskiden yeniye), markanın görünürlüğü 0-1. */
  tests: { at: string; visibility: number; demo: boolean }[];
  actions: ActionItem[];
  articles: { title: string; url: string | null; publishedAt: string | null }[];
}

export interface MonthlyReport {
  from: string;
  to: string;
  /** Dönem başındaki durum: dönemden önceki son test (yoksa dönemin ilk testi). */
  start: { at: string; visibility: number } | null;
  end: { at: string; visibility: number } | null;
  /** Dönem içindeki testler (trend için). */
  tests: { at: string; visibility: number }[];
  done: { title: string; at: string; visibilityThen: number | null }[];
  published: { title: string; url: string | null; at: string }[];
  next: { title: string; why: string; impact: string; status: string }[];
}

const RANK: Record<string, number> = { yüksek: 0, orta: 1, düşük: 2 };

export function buildMonthly(i: MonthlyInput): MonthlyReport {
  const to = new Date(i.now);
  const from = new Date(to.getTime() - i.days * 86400000);
  const inPeriod = (iso: string | null) => !!iso && new Date(iso) >= from && new Date(iso) <= to;
  const real = i.tests.filter((t) => !t.demo);
  const before = real.filter((t) => new Date(t.at) < from).at(-1);
  const within = real.filter((t) => inPeriod(t.at));
  const pick = (t?: { at: string; visibility: number }) => (t ? { at: t.at, visibility: t.visibility } : null);
  return {
    from: from.toISOString(),
    to: to.toISOString(),
    start: pick(before ?? within[0]),
    end: pick(within.at(-1)),
    tests: within.map((t) => ({ at: t.at, visibility: t.visibility })),
    done: i.actions
      .filter((a) => a.status === "done" && inPeriod(a.doneAt))
      .sort((a, b) => a.doneAt!.localeCompare(b.doneAt!))
      .map((a) => ({ title: a.title, at: a.doneAt!, visibilityThen: a.doneVisibility })),
    published: i.articles.filter((a) => inPeriod(a.publishedAt)).map((a) => ({ title: a.title, url: a.url, at: a.publishedAt! })),
    // Sırada: önce üzerinde çalışılanlar, sonra etkisi yüksek olanlar.
    next: i.actions
      .filter((a) => a.status === "open" || a.status === "doing")
      .sort((a, b) => (a.status === "doing" ? 0 : 1) - (b.status === "doing" ? 0 : 1) || (RANK[a.impact] ?? 1) - (RANK[b.impact] ?? 1))
      .slice(0, 5)
      .map((a) => ({ title: a.title, why: a.why, impact: a.impact, status: a.status })),
  };
}
