export type GuideSection = { h: string; p: string[] };

/** Ücretsiz araç rehberleri: araç sayfalarının altında ve /rehber merkezinde aynı metin. */
export interface ToolGuideData { slug: string; href: string; label: string; title: string; blurb: string; sections: GuideSection[] }

/** Site hızı testi Google PageSpeed anahtarı olmadan çalışmaz; anahtar yokken vitrinde (menü, rehber, ana sayfa, site haritası) gösterilmez. */
export const speedReady = () => !!process.env.GOOGLE_PSI_API_KEY;
export const liveGuides = () => TOOL_GUIDES.filter((g) => g.slug !== "hiz" || speedReady());

export const TOOL_GUIDES: ToolGuideData[] = [
  {
    slug: "ai-test",
    href: "/ai-gorunurluk-testi",
    label: "AI görünürlük testi",
    title: "AI görünürlüğü (GEO) rehberi",
    blurb: "Siten ChatGPT, Gemini ve Perplexity'de kaynak gösterilmeye hazır mı; GEO'nun temelleri.",
    sections: [
      { h: "AI görünürlüğü nedir?", p: ["Müşteriler artık bir ürün ya da hizmeti yalnız Google'da değil, ChatGPT, Gemini, Claude ve Perplexity'ye sorarak da araştırıyor. AI görünürlüğü, markanın bu cevaplarda anılması, önerilmesi ve kaynak olarak gösterilmesidir. Buna yönelik çalışmaya GEO (Generative Engine Optimization) da denir."] },
      { h: "AI motorları siteleri nasıl seçer?", p: ["AI motorları cevap verirken çoğu zaman web'de arama yapar, bulduğu sayfaları okur ve cevabı bunlardan derler. Bir sitenin kaynak olabilmesi için önce okunabilmesi gerekir: botlar robots.txt ya da güvenlik duvarıyla engellenmemeli, içerik JavaScript'e gömülü kalmadan HTML'de görünmelidir.", "Okunabilen sayfalar arasında, soruyu doğrudan ve açık cevaplayan, kim tarafından yazıldığı ve ne zaman güncellendiği belli olan içerikler öne çıkar."] },
      { h: "Bu test hangi hazırlıkları ölçer?", p: ["AI botlarına erişim, yapısal veri (JSON-LD), doğrudan cevap veren içerik, meta bilgiler, site haritası ve güven sinyalleri gibi teknik ve içerik şartlarını kontrol eder.", "llms.txt dosyasına da bakar. llms.txt, sitenin AI'ya özetini sunmak için önerilmiş bir dosyadır; henüz resmi bir standart değildir ve büyük motorların ne kadar kullandığı net değildir. Eklemesi kolay olduğu için önerilir ama tek başına sonucu değiştirmez."] },
      { h: "Hazır olmak, görünür olmak demek değildir", p: ["Bu test sitenin AI tarafından okunmaya ve kaynak gösterilmeye hazır olup olmadığını ölçer. Markanın gerçek cevaplarda kaç kez anıldığını, rakiplerin önüne geçip geçmediğini ve hangi sitelerin kaynak gösterildiğini görmek için soruları AI motorlarına düzenli olarak sorup cevapları ölçmek gerekir. Epicsem bunu ücretsiz deneme hesabıyla her hafta yapar."] },
    ],
  },
  {
    slug: "robots",
    href: "/ucretsiz-robots-kontrol",
    label: "AI botu kontrolü",
    title: "robots.txt ve AI botları rehberi",
    blurb: "robots.txt nedir, AI botlarının farkı ve engel nasıl kaldırılır.",
    sections: [
      { h: "robots.txt nedir?", p: ["robots.txt, sitenin kök dizininde duran (siteniz.com/robots.txt) düz bir metin dosyasıdır. Botlara sitenin hangi bölümlerini tarayabileceklerini söyler. Her kural grubu bir User-agent satırıyla başlar, altındaki Allow ve Disallow satırları o botun neyi okuyup okuyamayacağını belirler.", "Dosya bir istektir, kilit değildir: kurallara uyan botlar onu okur ve uyar. Sayfayı gerçekten gizlemek için şifre ya da sunucu tarafı erişim kontrolü gerekir."] },
      { h: "AI botları neden önemli?", p: ["ChatGPT, Claude, Perplexity ve Gemini gibi motorlar bir soruya cevap verirken web sayfalarını okur ve kaynak gösterir. Botları robots.txt ile engellenen bir site, bu cevaplarda kaynak olarak çıkma şansını büyük ölçüde kaybeder.", "Çoğu engel bilinçli değildir: güvenlik eklentileri, hazır temalar ya da yıllar önce eklenmiş genel bir 'User-agent: *' ve 'Disallow: /' kuralı yeni AI botlarını da kapsar."] },
      { h: "Kaynak, canlı okuma ve eğitim botları arasındaki fark", p: ["Kaynak (arama) botları, AI motorunun arama dizinini oluşturur; cevaplarda bağlantı verilen sayfalar buradan gelir. Örnek: OAI-SearchBot, Claude-SearchBot, PerplexityBot.", "Canlı okuma botları, bir kullanıcı sohbet içinde bir sayfayı istediğinde o anda siteye gelir. Örnek: ChatGPT-User, Claude-User, Perplexity-User.", "Eğitim botları, içeriği modelin eğitiminde kullanmak için toplar. Örnek: GPTBot, ClaudeBot, Google-Extended. Bunları engellemek kaynak gösterilmeni doğrudan engellemez; içeriğinin eğitimde kullanılmasını istemiyorsan engellemek meşru bir tercihtir."] },
      { h: "Engeli nasıl kaldırırım?", p: ["Araç engelli bir cevap botu bulursa, o bot için 'User-agent: BotAdı' ve 'Allow: /' satırlarını verir. Bunları robots.txt dosyanın sonuna ekle. Bot adıyla yazılmış bir grup, genel 'User-agent: *' grubunun önüne geçer; böylece diğer kurallarını bozmadan yalnız o botu açarsın.", "WordPress kullanıyorsan robots.txt çoğu zaman bir SEO eklentisinin ayarlarından düzenlenir. Cloudflare gibi bir hizmet kullanıyorsan bot engelleme ayarlarına da bak: robots.txt izin verse bile güvenlik duvarı botu kapıda durdurabilir."] },
      { h: "Değişiklikten sonra ne yapmalıyım?", p: ["Dosyayı kaydettikten sonra bu aracı yeniden çalıştırıp sonucu kontrol et. AI motorlarının siteyi yeniden taraması zaman alır; değişikliğin cevaplara yansıması günler ya da haftalar sürebilir. Markanın AI cevaplarında gerçekten anılıp anılmadığını ücretsiz hesapla haftalık olarak ölçebilirsin."] },
    ],
  },
  {
    slug: "meta",
    href: "/ucretsiz-meta-kontrol",
    label: "Meta etiket kontrolü",
    title: "Meta etiketleri rehberi",
    blurb: "Title, meta açıklama, canonical, noindex, Open Graph ve yapısal veri.",
    sections: [
      { h: "Title etiketi", p: ["Title, arama sonucunda tıklanan mavi başlıktır ve sayfanın ne hakkında olduğunu hem kullanıcıya hem arama motoruna söyler. Her sayfada farklı olmalı ve ana konuyu başta söylemelidir.", "Google başlıkları piksel genişliğine göre keser; 30–60 karakter çoğu zaman tamamen görünür. Marka adını sona koymak, asıl konuya yer bırakır."] },
      { h: "Meta açıklama", p: ["Meta açıklama, başlığın altındaki kısa metindir. Doğrudan bir sıralama sinyali değildir ama tıklanma oranını etkiler: sayfada ne bulunacağını ve neden tıklanması gerektiğini anlatmalıdır.", "Google bazen açıklamayı sayfadaki başka bir metinle değiştirir. Yine de 70–160 karakterlik, sayfaya özgü bir açıklama yazmak, bunun olma ihtimalini azaltır."] },
      { h: "Canonical ve noindex", p: ["Canonical etiketi, aynı içeriğin birden fazla adresi varsa (parametreli adresler, www ve www'suz sürümler gibi) asıl adresin hangisi olduğunu söyler. Google bunu bir ipucu olarak değerlendirir, kesin komut olarak değil.", "Meta robots içindeki noindex ise sayfanın arama sonuçlarına girmemesini ister. Yayındaki önemli bir sayfada yanlışlıkla bırakılmış noindex, sayfanın tamamen görünmez olmasına yol açar; bu yüzden araç bunu ilk sırada kontrol eder."] },
      { h: "H1, Open Graph ve yapısal veri", p: ["Sayfada konuyu söyleyen tek bir H1 başlığı olması, hem okuyucu hem botlar için yapıyı netleştirir.", "Open Graph (og:title, og:description, og:image) ve X kartı etiketleri, sayfa WhatsApp, LinkedIn ya da X'te paylaşıldığında görünen önizlemeyi belirler.", "JSON-LD yapısal veri, sayfadaki işletme, ürün, makale ya da SSS bilgisini makinelerin okuyabileceği biçimde verir. Arama motorları ve AI motorları içeriği bununla daha doğru anlar."] },
      { h: "Tek sayfa değil, tüm site", p: ["Bu araç yazdığın tek sayfaya bakar. Sitendeki tüm sayfalarda eksik başlık, tekrarlanan açıklama ve kırık etiketleri bulmak için ücretsiz hesapla site denetimini çalıştırabilirsin."] },
    ],
  },
  {
    slug: "sira",
    href: "/ucretsiz-sira-bulucu",
    label: "Google sıra bulucu",
    title: "Google sırası rehberi",
    blurb: "Google sırası neden herkese farklı görünür, hangi kelimeler takip edilmeli, sıra nasıl yükselir.",
    sections: [
      { h: "Google'daki sıram neden herkese farklı görünüyor?", p: ["Google sonuçları konuma, cihaza, dile ve kişinin arama geçmişine göre değişebilir. Kendi tarayıcında arama yapınca sık ziyaret ettiğin siteler daha yukarıda görünebilir. Bu yüzden sırayı ölçerken kişiselleştirme olmadan, sabit bir konum ve cihazla bakmak gerekir; araç Google Türkiye, masaüstü ve Türkçe sonuçlarla ölçer."] },
      { h: "Hangi kelimeleri kontrol etmeliyim?", p: ["Müşterinin seni ararken yazacağı kelimelerle başla: ürün ya da hizmet adı, şehirle birlikte yazılan aramalar (ör. 'kadıköy diş kliniği') ve satın almaya yakın sorular. Yalnız marka adını ölçmek yanıltıcıdır; marka aramasında çoğu site zaten ilk sıradadır."] },
      { h: "AI özeti çıkan aramalar", p: ["Bazı aramalarda Google sonuçların üstünde yapay zekâ ile yazılmış bir özet gösterir. Bu aramalarda ilk sırada olmak bile tıklamayı garanti etmez; özetin hangi sitelere kaynak verdiği önemlidir. Araç, aradığın kelimede böyle bir özet çıkıp çıkmadığını da gösterir."] },
      { h: "Sıramı nasıl yükseltirim?", p: ["Önce üstündeki rakip sayfalara bak: aramayı yapan kişinin sorusunu hangi başlıklar ve hangi içerikle cevaplıyorlar? Sayfan aynı soruyu daha net ve daha güncel cevaplamalı, başlığı ve açıklaması aramayla örtüşmeli, teknik olarak sorunsuz açılmalıdır.", "Sıra tek bir ölçümle değil, zaman içindeki değişimle anlaşılır. Kelimelerini ücretsiz hesapla her gün takip edersen düşüşleri ve nedenlerini erken görürsün."] },
    ],
  },
  {
    slug: "hiz",
    href: "/ucretsiz-site-hizi",
    label: "Site hızı testi",
    title: "Site hızı rehberi",
    blurb: "Core Web Vitals, gerçek kullanıcı verisi ve siteyi hızlandırmanın yolları.",
    sections: [
      { h: "Core Web Vitals nedir?", p: ["Core Web Vitals, Google'ın bir sayfanın kullanıcıya nasıl hissettirdiğini ölçtüğü üç değerdir: ana içeriğin ne kadar sürede göründüğü (LCP), tıklamalara ne kadar hızlı tepki verildiği (INP) ve sayfa yüklenirken içeriğin ne kadar kaydığı (CLS).", "Google bu değerleri sayfa deneyimi sinyallerinin parçası olarak kullanır. Hız tek başına sıralamayı belirlemez ama içerikleri benzer sayfalar arasında fark yaratabilir; daha önemlisi, yavaş açılan sayfayı ziyaretçi beklemeden kapatır."] },
      { h: "Gerçek kullanıcı verisi ve test puanı farkı", p: ["Gerçek kullanıcı verisi, Chrome kullanıcılarının son 28 günde sayfayı açarken yaşadığı deneyimdir; Google'ın değerlendirmede baktığı veri budur. Ziyaretçilerin %75'inin yaşadığı değer esas alınır.", "Hız puanı ise Google'ın sayfayı o an bir test cihazında yüklemesiyle hesaplanır. Sorunları bulmak için kullanışlıdır ama ölçümden ölçüme birkaç puan oynayabilir."] },
      { h: "Mobil mi masaüstü mü?", p: ["Google siteleri ağırlıklı olarak mobil sürümüne göre değerlendirir ve Türkiye'de aramaların büyük kısmı telefondan yapılır. Önce mobil sonucu düzelt; mobil ölçüm daha yavaş bir cihaz ve ağ varsayar, bu yüzden puan masaüstünden düşük çıkması normaldir."] },
      { h: "Siteyi nasıl hızlandırırım?", p: ["En sık görülen nedenler büyük ve sıkıştırılmamış görseller, sayfanın açılışını bekleten JavaScript ve CSS dosyaları, yavaş sunucu yanıtı ve sonradan yüklenip içeriği kaydıran reklam ya da görsellerdir.", "Görselleri WebP/AVIF biçiminde ve gerçek boyutunda sun, ekranın altında kalan görselleri tembel yükle (lazy load), kullanılmayan eklenti ve betikleri kaldır, görsellere genişlik ve yükseklik ver. WordPress'te bir önbellek eklentisi ve iyi bir barındırma çoğu zaman en hızlı kazancı sağlar.", "Araçtaki 'Sayfayı en çok yavaşlatanlar' listesi, Google'ın bu sayfa için tahmin ettiği en büyük kazanımları sıralar; oradan başla."] },
    ],
  },
];
