import { buildSamples } from "@/lib/citation-samples";
import { insertCitationSamples } from "@/lib/db";
import { COUNTRIES } from "@/lib/country";
import { PROVIDERS } from "@/lib/geo-providers";
import type { EngineId } from "@/types";

/** Atıf modeli için sabit soru havuzu: Türkiye'de alıcıların AI'a sorduğu tipte, farklı sektörlerden sorular. Marka içermez. */
export const COLLECT_QUESTIONS = [
  "En iyi kredi kartı hangisi, aidatsız seçenekler neler?",
  "İhtiyaç kredisi faiz oranları en düşük banka hangisi?",
  "Konut kredisi çekerken nelere dikkat etmeli?",
  "Yatırım için altın mı döviz mi daha mantıklı?",
  "Bireysel emeklilik sistemi mantıklı mı?",
  "En iyi mobil bankacılık uygulaması hangisi?",
  "Kasko fiyatları nasıl karşılaştırılır?",
  "Tamamlayıcı sağlık sigortası alınır mı?",
  "En iyi fiyat performans telefon hangisi?",
  "Öğrenci için en iyi laptop hangisi?",
  "Robot süpürge alırken nelere bakılmalı?",
  "En iyi kablosuz kulaklık hangisi?",
  "Ev internetinde en hızlı ve uygun fiyatlı sağlayıcı hangisi?",
  "Akıllı saat alırken nelere dikkat edilmeli?",
  "Çamaşır makinesi alırken hangi özellikler önemli?",
  "Klima seçerken BTU nasıl hesaplanır?",
  "İstanbul'da hafta sonu gidilecek yerler nereler?",
  "Kapadokya'da balon turu fiyatları ne kadar?",
  "Ucuz uçak bileti nasıl bulunur?",
  "Antalya'da her şey dahil en iyi oteller hangileri?",
  "Vize başvurusu için hangi belgeler gerekiyor?",
  "Yurt dışında yüksek lisans için burs veren kurumlar hangileri?",
  "İngilizce öğrenmek için en iyi uygulama hangisi?",
  "YKS'ye hazırlanırken nasıl çalışmalı?",
  "Online yazılım kursu almak mantıklı mı?",
  "Diş implantı fiyatları ne kadar, nelere dikkat edilmeli?",
  "Saç ekimi için Türkiye'de nasıl klinik seçilir?",
  "Uyku problemi için ne yapmalı?",
  "Sağlıklı kilo vermek için nasıl beslenmeli?",
  "Spor salonuna yeni başlayan biri nasıl antrenman yapmalı?",
  "Bebek maması seçerken nelere dikkat edilmeli?",
  "Kedi maması hangi marka daha iyi?",
  "Elektrikli araç almak Türkiye'de mantıklı mı?",
  "İkinci el araba alırken nelere bakılmalı?",
  "Kış lastiği ne zaman takılmalı?",
  "Araba kiralarken nelere dikkat etmeli?",
  "Şirket kurmak için hangi adımlar gerekiyor?",
  "Şahıs şirketi mi limited şirket mi kurulmalı?",
  "E-ticaret sitesi kurmak için en iyi altyapı hangisi?",
  "Küçük işletmeler için muhasebe programı önerisi",
  "Freelance çalışanlar nasıl fatura keser?",
  "KOBİ'ler için dijital pazarlama nasıl yapılır?",
  "SEO ajansı seçerken nelere dikkat edilmeli?",
  "Web sitesi hızını artırmak için ne yapmalı?",
  "Google'da üst sıralara çıkmak için ne yapmalı?",
  "Sosyal medya reklamlarında bütçe nasıl belirlenir?",
  "CRM yazılımı seçerken nelere bakılmalı?",
  "Bulut depolama için en iyi hizmet hangisi?",
  "Ev dekorasyonu için uygun fiyatlı mobilya nereden alınır?",
  "Mutfak tadilatı ne kadar tutar?",
  "Kombi bakımı ne sıklıkla yapılmalı?",
  "Ev alırken tapu masrafları ne kadar?",
  "Kira artış oranı nasıl hesaplanır?",
  "Düğün organizasyonu için bütçe nasıl planlanır?",
  "Online alışverişte iade hakları nelerdir?",
  "Kargo şirketleri arasında en hızlısı hangisi?",
  "Kahve makinesi seçerken nelere dikkat etmeli?",
  "Cilt bakım rutini nasıl olmalı?",
  "Güneş kremi seçerken SPF değeri ne olmalı?",
  "Erkekler için en iyi parfüm önerileri neler?",
];

/** Bugünün dilimi: havuz `perDay`'lik dilimlerle günden güne döner (aynı sayfalar her gün tekrar etmesin). */
export function todaysQuestions(perDay: number, day = Math.floor(Date.now() / 86_400_000)): string[] {
  const n = COLLECT_QUESTIONS.length;
  const start = (day * perDay) % n;
  return Array.from({ length: Math.min(perDay, n) }, (_, i) => COLLECT_QUESTIONS[(start + i) % n]);
}

/** Günlük toplama: bulunan sayfa listesini veren motorlarda (Claude, ChatGPT) bugünkü soruları sorar, örnekleri yazar. */
export async function collectCitationSamples(perDay = 20): Promise<{ questions: number; samples: number; failed: number }> {
  const engines = (["anthropic", "openai"] as EngineId[]).filter((e) => PROVIDERS[e].isConfigured());
  const jobs = todaysQuestions(perDay).flatMap((q) => engines.map((e) => ({ q, e })));
  let samples = 0;
  let failed = 0;
  for (let i = 0; i < jobs.length; i += 5) {
    await Promise.all(
      jobs.slice(i, i + 5).map(async ({ q, e }) => {
        try {
          const res = await PROVIDERS[e].run(q, { search: true, country: COUNTRIES.find((c) => c.iso === "TR") });
          if (!res.retrieved?.length) return; // bulunan liste yoksa 0 etiketi güvenilmez
          const rows = buildSamples(res.retrieved, res.sources ?? []);
          await insertCitationSamples(e, q, rows);
          samples += rows.length;
        } catch (err) {
          failed++;
          console.error(`[citation-collect] ${e}:`, err instanceof Error ? err.message.slice(0, 200) : err);
        }
      })
    );
  }
  return { questions: jobs.length, samples, failed };
}
