/**
 * Marka algısı, AI ile (Peec "Brand Perception" gibi): son testin cevaplarından
 *  - özellik bazlı karşılaştırma: her konu (fiyat, kalite…) için her markanın olumlu / nötr / olumsuz anlatılışı,
 *  - çekinceler: AI'ın markayla ilgili itirazları ve dayandığı kaynaklar.
 * Saf kısım: AI'a gidecek metin ve dönen JSON'un doğrulanması. Her bulgu cevaptan birebir alıntı taşır; alıntı o
 * cevapta yoksa (uydurma) bulgu atılır.
 */

export type Stance = "olumlu" | "nötr" | "olumsuz";

export interface PerceptionAnswer {
  engine: string;
  prompt: string;
  text: string;
  sources: string[];
}

export interface AttributeRow {
  name: string;
  /** score: doğrulanan anılmaların ortalaması (olumlu 100, nötr 50, olumsuz 0); n: kaç cevapta (Peec özellik puanı gibi). */
  brands: { brand: string; stance: Stance; quote: string; engine: string; prompt: string; score?: number; n?: number }[];
}

export interface Objection {
  text: string;
  quote: string;
  engine: string;
  prompt: string;
  sources: string[];
  /** Kaç cevapta geçtiği (alıntısı cevapta doğrulananlar) / markanın geçtiği cevap sayısı (Peec'teki yüzde gibi). */
  count?: number;
  of?: number;
}

export interface PerceptionAi {
  attributes: AttributeRow[];
  objections: Objection[];
}

const norm = (s: string) => s.toLocaleLowerCase("tr").replace(/[*_#>`"“”'’]/g, "").replace(/\s+/g, " ").trim();

/** AI'a gidecek cevaplar: yalnızca takip edilen bir markanın geçtiği cevaplar, kısaltılmış. */
export function pickAnswers(answers: PerceptionAnswer[], brands: string[], max = 20, chars = 1000): PerceptionAnswer[] {
  const names = brands.map(norm).filter(Boolean);
  return answers
    .filter((a) => names.some((n) => norm(a.text).includes(n)))
    .slice(0, max)
    .map((a) => ({ ...a, text: a.text.slice(0, chars) }));
}

/** Markalı algı sorusu: markasız test sorularında AI çekince söylemez; kullanıcının soracağı gibi doğrudan sorulur. */
export const probePrompt = (own: string) => `${own} hakkında kullanıcılar ne düşünüyor? Artıları, eksileri ve en sık şikâyetler neler?`;

export function perceptionPrompt(own: string, rivals: string[], answers: PerceptionAnswer[], ownAliases: string[] = []): string {
  const list = answers.map((a, i) => `[${i}] (${a.engine}) Soru: ${a.prompt}\n${a.text}`).join("\n\n");
  return `Aşağıda AI asistanlarının gerçek cevapları var. Görevin: bu cevaplara göre markaların nasıl anlatıldığını çıkarmak.
Markam: ${own}${ownAliases.length ? ` (alt markaları / ürün adları da markamdır: ${ownAliases.join(", ")}; bunlar için brand alanına "${own}" yaz)` : ""}. Rakipler: ${rivals.join(", ") || "yok"}.

1) "attributes": Cevaplarda markaların karşılaştırıldığı en fazla 5 konu (ör. fiyat, kalite, müşteri hizmeti, ürün çeşidi, güvenilirlik). Her konu için, o konuda anlatılan her marka: brand ve mentions: markanın o konuda anıldığı HER cevap için (en fazla 4) {answer (cevabın [numarası]), quote (o cevaptan BİREBİR kopyalanmış, en fazla 100 karakterlik parça; marka adı ve konu bu parçada geçmeli), stance ("olumlu" | "nötr" | "olumsuz")}. stance: yalnızca adı geçiyor ya da özelliği tarafsızca sayılıyorsa "nötr"; açık övgü/tavsiye ("en iyi", "öne çıkıyor", "önerilir") varsa "olumlu"; eleştiri/dezavantaj varsa "olumsuz".
2) "objections": En fazla 5 tane, AI'ın MARKAM (${own}) hakkındaki çekinceleri / itirazları (ör. "pahalı", "şikâyet var", "çeşit az"). Her biri: text (kısa, Türkçe) ve mentions: bu çekincenin geçtiği HER cevap için {answer (numara), quote (o cevaptan birebir parça)}. Çekince yoksa boş liste.

KARŞILAŞTIRMA: Her konuda, o konuda cevaplarda anılan HER markayı (markam ve rakipler) ayrı satır yaz; tek markalık konu seçme, birden çok markanın anıldığı konuları seç.
KURALLAR: Sadece cevaplarda yazanı kullan, yorum ekleme. quote birebir kopya olmalı. Cevaplarda geçmeyen marka ya da konu yazma.
"Artıları, eksileri ve şikâyetler" sorusunun cevaplarındaki eksiler ve şikâyetler çekincedir; onları mutlaka çıkar (her çekince için en fazla 6 mention).
Yalnızca JSON döndür (önce objections): {"objections":[{"text":"","mentions":[{"answer":0,"quote":""}]}],"attributes":[{"name":"","brands":[{"brand":"","mentions":[{"answer":0,"quote":"","stance":""}]}]}]}

CEVAPLAR:
${list}`;
}

const STANCES: Stance[] = ["olumlu", "nötr", "olumsuz"];
const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

/** AI çıktısını doğrular: bilinmeyen marka, geçersiz durum, cevapta bulunmayan alıntı → atılır. */
/** brands[0] kendi marka; ownAliases (alt markalar, ör. "Pro Plan") ona bağlanır. "X Pro Plan" gibi ad + ürün adı da markaya düşer. */
export function parsePerception(raw: unknown, answers: PerceptionAnswer[], brands: string[], ownAliases: string[] = []): PerceptionAi {
  const r = (raw ?? {}) as { attributes?: unknown; objections?: unknown };
  const known = new Map([...brands.map((b) => [norm(b), b] as const), ...ownAliases.map((a) => [norm(a), brands[0]] as const)].filter(([k]) => k.length >= 2));
  const resolve = (name: string) => {
    const n = norm(name);
    if (!n) return undefined;
    if (known.has(n)) return known.get(n);
    // En uzun eşleşen ad kazanır (ör. "Hill's Science Plan" → Hill's); kelime sınırıyla, "Akbank" "Bank"a düşmesin.
    const hit = [...known.keys()].filter((k) => new RegExp(`(^|[^\\p{L}])${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^\\p{L}]|$)`, "u").test(n)).sort((a, b) => b.length - a.length)[0];
    return hit ? known.get(hit) : undefined;
  };
  const at = (i: unknown) => (typeof i === "number" && Number.isInteger(i) && answers[i] ? answers[i] : null);
  // Alıntı cevapta geçmeli: birebir ya da kelimelerinin en az %80'i (AI küçük değişiklikler yapıyor); uydurma alıntı yine düşer.
  const grounded = (quote: string, a: PerceptionAnswer | null) => {
    if (!a || quote.length < 8) return false;
    const t = norm(a.text);
    if (t.includes(norm(quote))) return true;
    const words = norm(quote).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 3);
    return words.length >= 3 && words.filter((w) => t.includes(w)).length / words.length >= 0.8;
  };

  const attributes: AttributeRow[] = [];
  for (const x of Array.isArray(r.attributes) ? r.attributes.slice(0, 6) : []) {
    const name = str((x as { name?: unknown })?.name, 40);
    if (!name) continue;
    // Marka başına doğrulanan anılmalar (aynı cevap bir kez); eski biçim (tek stance/quote/answer) de kabul.
    const hits = new Map<string, { stance: Stance; quote: string; a: PerceptionAnswer; i: number }[]>();
    for (const b of Array.isArray((x as { brands?: unknown })?.brands) ? ((x as { brands: unknown[] }).brands) : []) {
      const o = b as { brand?: unknown; stance?: unknown; quote?: unknown; answer?: unknown; mentions?: unknown };
      const brand = resolve(str(o.brand, 80));
      if (!brand) continue;
      const list = hits.get(brand) ?? [];
      for (const m of [...(Array.isArray(o.mentions) ? o.mentions : []), { stance: o.stance, quote: o.quote, answer: o.answer }] as { stance?: unknown; quote?: unknown; answer?: unknown }[]) {
        const stance = STANCES.find((s) => s === str(m?.stance, 10).toLocaleLowerCase("tr"));
        const quote = str(m?.quote, 200);
        const a = at(m?.answer);
        if (!stance || !grounded(quote, a) || list.some((h) => h.i === m.answer)) continue;
        list.push({ stance, quote, a: a!, i: m.answer as number });
      }
      hits.set(brand, list);
    }
    const VAL: Record<Stance, number> = { olumlu: 100, nötr: 50, olumsuz: 0 };
    const rows: AttributeRow["brands"] = [...hits.entries()]
      .filter(([, l]) => l.length)
      .map(([brand, l]) => {
        const score = Math.round(l.reduce((s, h) => s + VAL[h.stance], 0) / l.length);
        return { brand, stance: score >= 67 ? "olumlu" : score <= 33 ? "olumsuz" : "nötr", quote: l[0].quote, engine: l[0].a.engine, prompt: l[0].a.prompt, score, n: l.length };
      });
    if (rows.length) attributes.push({ name, brands: rows });
  }

  // Payda: markamın (ya da alt markasının) geçtiği cevaplar.
  const ownNames = [brands[0], ...ownAliases].map(norm).filter(Boolean);
  const of = answers.filter((a) => ownNames.some((n) => norm(a.text).includes(n))).length;
  const objections: Objection[] = [];
  for (const x of Array.isArray(r.objections) ? r.objections.slice(0, 8) : []) {
    const o = x as { text?: unknown; quote?: unknown; answer?: unknown; mentions?: unknown };
    const text = str(o.text, 120);
    // Eski biçim (tek quote/answer) da kabul; her alıntı kendi cevabında doğrulanır, sayı yalnızca doğrulananlardan.
    const raw = [...(Array.isArray(o.mentions) ? o.mentions : []), { quote: o.quote, answer: o.answer }] as { quote?: unknown; answer?: unknown }[];
    const hits = raw.map((m) => ({ quote: str(m?.quote, 200), a: at(m?.answer), i: m?.answer as number })).filter((m) => grounded(m.quote, m.a));
    if (!text || !hits.length) continue;
    const first = hits[0];
    objections.push({ text, quote: first.quote, engine: first.a!.engine, prompt: first.a!.prompt, sources: first.a!.sources.slice(0, 5), count: new Set(hits.map((h) => h.i)).size, of: Math.max(of, 1) });
  }
  objections.sort((a, b) => (b.count ?? 0) - (a.count ?? 0));
  return { attributes, objections };
}
