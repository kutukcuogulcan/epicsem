import type { GuideSection } from "./tool-guides.ts";

/** Rehber merkezi yazıları. draft: true olanlar adresinden okunur ama listelenmez, site haritasına girmez, noindex'tir (yayından önce onay). */
export interface Article { slug: string; title: string; description: string; updated: string; tool: string; draft: boolean; sections: GuideSection[] }

export const ARTICLES: Article[] = [
  {
    slug: "chatgpt-de-markam-nasil-cikar",
    title: "ChatGPT'de markam nasıl çıkar? AI cevaplarında önerilmenin yolu",
    description: "ChatGPT, Gemini ve Perplexity markaları nereden biliyor, durumunu nasıl ölçersin ve AI cevaplarında önerilme şansını artırmak için neler yapabilirsin.",
    updated: "2026-12-19",
    tool: "ai-test",
    draft: false,
    sections: [
      { h: "ChatGPT markaları nereden biliyor?", p: ["ChatGPT gibi asistanların bir markayı bilmesinin iki yolu vardır. Birincisi modelin eğitim verisidir: model, eğitildiği tarihe kadar web'de okuduğu metinlerden markalar hakkında genel bir bilgi edinir. İkincisi canlı aramadır: soru güncel bilgi ya da öneri gerektirdiğinde asistan web'de arama yapar, bulduğu sayfaları okur ve cevabını bu sayfalara dayandırarak kaynak bağlantısı verir.", "Bu yüzden AI cevaplarında görünmek iki işe dayanır: markan hakkında web'de yeterli ve tutarlı bilgi bulunması, ve sitenin canlı aramada bulunup okunabilmesi."] },
      { h: "Önce kendi durumunu ölç", p: ["Asistana markanın adını sormak yanıltıcıdır; adını verdiğin markayı çoğu zaman tanır. Asıl soru, müşterinin seni bilmeden sorduğu sorulardır: 'İstanbul'da en iyi diş kliniği hangisi?', 'küçük işletmeler için muhasebe programı önerir misin?' gibi.", "Bu soruları ChatGPT, Gemini, Claude ve Perplexity'ye ayrı ayrı sor. Aynı soru farklı zamanlarda farklı cevaplar alabilir; tek bir denemeye bakarak karar verme. Hangi markaların önerildiğini, senin anılıp anılmadığını ve hangi sitelerin kaynak gösterildiğini not et."] },
      { h: "Botların siteni okuyabildiğinden emin ol", p: ["ChatGPT'nin arama botu OAI-SearchBot, kullanıcı bir sayfa istediğinde gelen botu ise ChatGPT-User'dır. Diğer motorların da benzer botları vardır. robots.txt dosyan ya da güvenlik duvarın bu botları engelliyorsa site canlı aramada okunamaz.", "Çoğu engel bilinçli değildir; eski bir 'herkesi engelle' kuralı ya da bir güvenlik eklentisi yeni botları da durdurabilir. Ücretsiz AI botu kontrolüyle hangi botların engelli olduğunu bir dakikada görebilirsin."] },
      { h: "Soruları doğrudan cevaplayan sayfalar yaz", p: ["AI asistanları bir cevabı derlerken soruyu açık ve doğrudan cevaplayan sayfaları tercih eder. Sayfanın başında ne sunduğunu, kime uygun olduğunu, nerede hizmet verdiğini ve fiyat aralığını net cümlelerle yaz; bu bilgileri görselin ya da uzun bir girişin arkasına saklama.", "Müşterilerin sık sorduğu soruları başlık yap ve hemen altında kısa cevap ver. Ürün, hizmet ve işletme bilgilerini yapısal veriyle (JSON-LD) de işaretle; bu, makinelerin sayfayı doğru anlamasına yardım eder."] },
      { h: "Başka sitelerde adının geçmesi", p: ["AI cevapları sık sık karşılaştırma yazılarına, sektör listelerine, haber sitelerine, yorum platformlarına ve forumlara kaynak verir. Sadece kendi sitende kendini anlatman yetmez; bu tür sitelerde adının doğru bilgiyle geçmesi önerilme şansını artırır.", "Kendi sorularında hangi sitelerin kaynak gösterildiğine bak; bunlar senin için öncelikli yerlerdir. Orada yer almak için gerçek müşteri yorumları, sektör yayınlarında haber ve karşılaştırma listelerine başvuru gibi meşru yolları kullan."] },
      { h: "Marka bilgilerini her yerde tutarlı tut", p: ["İşletme adı, adres, telefon, ne iş yaptığın ve hizmet bölgen; sitende, Google İşletme Profili'nde ve rehber sitelerinde aynı olmalı. Farklı yerlerde çelişen bilgiler AI'ın seni yanlış tanıtmasına ya da hiç anmamasına yol açabilir.", "AI cevaplarında markan hakkında yanlış bir bilgi görürsen, doğrusunu kendi sitende açıkça yaz ve o bilginin kaynağı olan sayfayı düzeltmeye çalış."] },
      { h: "Sabırlı ol ve düzenli takip et", p: ["Yaptığın değişikliklerin cevaplara yansıması haftalar sürebilir; botların siteyi yeniden taraması ve motorların dizinlerini güncellemesi zaman alır. Bu yüzden aynı soruları düzenli aralıklarla sorup sonucu karşılaştırmak gerekir.", "Epicsem bu soruları ChatGPT, Gemini ve Google AI Overviews'a her hafta sorar; markanın kaç cevapta anıldığını, rakiplerin önüne geçip geçmediğini ve hangi sitelerin kaynak gösterildiğini raporlar."] },
    ],
  },
  {
    slug: "google-ai-ozeti-nedir",
    title: "Google AI özeti (AI Overviews) nedir, siteni nasıl etkiler?",
    description: "Google'ın arama sonuçlarının üstünde gösterdiği AI özetleri nedir, hangi aramalarda çıkar, sitene trafiğini nasıl etkiler ve özette kaynak gösterilmek için ne yapmalısın.",
    updated: "2026-12-19",
    tool: "sira",
    draft: false,
    sections: [
      { h: "Google AI özeti nedir?", p: ["Google AI özeti (İngilizcesiyle AI Overviews), bazı aramalarda sonuç listesinin en üstünde gösterilen, yapay zekâ ile yazılmış kısa bir cevaptır. Özet, sorunun cevabını birkaç cümlede toplar ve yanında bilgiyi aldığı sitelere bağlantılar verir.", "Kullanıcı bu özeti okuyarak cevabı sonuçlara tıklamadan öğrenebilir ya da kaynak bağlantılarından birine geçebilir."] },
      { h: "Hangi aramalarda çıkar?", p: ["AI özeti her aramada çıkmaz. Genellikle bir şeyin nasıl yapıldığını, ne olduğunu ya da iki seçeneğin farkını soran bilgi aramalarında görülür. Doğrudan bir siteye ya da markaya gitmek için yapılan aramalarda daha seyrek çıkar.", "Kendi kelimelerinde özet çıkıp çıkmadığını görmek için ücretsiz sıra bulucuyu kullanabilirsin; araç, aradığın kelimede özet gösterilip gösterilmediğini de söyler."] },
      { h: "Sitenin trafiğini nasıl etkiler?", p: ["Cevabı özette bulan kullanıcı sonuçlara tıklamayabilir; bu yüzden özet çıkan aramalarda ilk sırada olmak bile eskisi kadar tıklama getirmeyebilir. Öte yandan özette kaynak olarak gösterilmek, markanın sonuçların en üstünde görünmesini sağlar.", "Bu yüzden yalnız sıraya değil, özet çıkan kelimelerde kaynaklar arasında olup olmadığına da bakmak gerekir. Search Console'da bu kelimelerdeki tıklama ve gösterim değişimini izlemek, etkiyi kendi sitende görmenin en doğru yoludur."] },
      { h: "Özette kaynak gösterilmek için ne yapmalı?", p: ["Google'ın açıklamasına göre AI özetinde kaynak olarak gösterilmek için özel bir işaretleme gerekmez: sayfanın Google'da dizine eklenmiş ve arama sonucunda açıklama metniyle (snippet) gösterilebilir olması gerekir. Yani temel SEO kuralları burada da geçerlidir.", "Soruyu doğrudan cevaplayan, açık başlıklarla bölünmüş, güncel ve kimin yazdığı belli içerikler öne çıkar. Sayfanın teknik olarak sorunsuz açılması, meta etiketlerinin doğru olması ve yanlışlıkla 'noindex' ya da 'nosnippet' içermemesi gerekir."] },
      { h: "Özette görünmek istemiyorsan", p: ["Bir sayfanın içeriğinin özette kullanılmasını istemiyorsan 'nosnippet' ya da 'max-snippet' gibi snippet kontrollerini kullanabilirsin. Ancak bunlar sayfanın normal arama sonucundaki açıklamasını da kısıtlar.", "robots.txt'deki Google-Extended kuralı, içeriğinin Gemini modellerinin eğitiminde kullanılmasıyla ilgilidir; Google'a göre arama sonuçlarını ve AI özetlerini etkilemez."] },
      { h: "Takip et", p: ["Hangi kelimelerde özet çıktığı ve sitenin kaynaklar arasında olup olmadığı zamanla değişir. Önemli kelimelerini düzenli olarak kontrol et; özet çıkan ama kaynak olmadığın kelimeler, içeriğini güçlendirmen gereken yerleri gösterir."] },
    ],
  },
];

export const publishedArticles = () => ARTICLES.filter((a) => !a.draft);
