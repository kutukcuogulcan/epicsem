import { NAV_GROUPS } from "./nav-groups.ts";

/**
 * Kullanım kılavuzu (/yardim): her ürün için "nasıl kullanılır" sayfası (Arvow yardım merkezi düzeni).
 * Metinlerde **kalın** yazılanlar ekrandaki düğme/sekme adlarıdır; sayfada kalın gösterilir.
 */
export interface HelpSection {
  h: string;
  /** Sıralı adımlar: her biri tek eylem. */
  steps?: string[];
  /** Sırasız seçenekler / açıklamalar. */
  bullets?: string[];
}
export interface HelpGuide {
  slug: string;
  /** NAV_GROUPS başlığı ya da "Başlarken". */
  collection: string;
  /** Ürün adı (menüdeki etiket). */
  label: string;
  /** "Sıra Takibi nasıl kullanılır?" */
  title: string;
  /** Uygulamadaki sayfa. */
  href: string;
  /** Kısa açıklama (liste ve meta description, ~150 karakter). */
  blurb: string;
  /** 2-3 cümle: ne işe yarar, ne zaman kullanılır. */
  overview: string[];
  sections: HelpSection[];
  tip?: string;
  warn?: string;
  faq: { q: string; a: string }[];
}

export const HELP_COLLECTIONS = ["Başlarken", "Kelime ve Trafik", "Sıralama ve AI", "Teknik SEO", "İçerik ve Rapor"];

export const HELP_GUIDES: HelpGuide[] = [
  {
    slug: "baslarken",
    collection: "Başlarken",
    label: "Başlarken",
    title: "Epicsem'e nasıl başlanır?",
    href: "/onboarding",
    blurb: "İlk projeni site adresinden kur, Genel Bakış'taki Başlarken listesiyle adım adım ilerle.",
    overview: [
      "Epicsem'de her şey bir projeyle başlar: sitenin adresi, marka bilgilerin, rakiplerin ve takip edeceğin AI soruları. Kurulum sihirbazı bunların çoğunu sitenden kendisi çıkarır, sen kontrol edip onaylarsın.",
      "Proje kurulunca **Genel Bakış**'taki **Başlarken** listesi sana sıradaki adımları gösterir.",
    ],
    sections: [
      {
        h: "İlk projeyi kurmak",
        steps: [
          "Henüz projen yoksa giriş yapınca kurulum sihirbazı kendiliğinden açılır. Sonradan yeni proje için sol alttaki proje seçiciden **+ Yeni proje (sihirbaz)**'a tıkla.",
          "**Site adresi** alanına siteni yaz (ör. siteniz.com), **İçerik dili** ve **Pazar**'ı seç, **Siteyi analiz et**'e tıkla. Site taranır; marka profili, rakipler, konular ve AI soruları sırayla hazırlanır.",
          "**Marka** adımında **Marka adı**, **Site**, **Ne yapıyor?**, **Sektör** ve **Ürün / hizmetler** alanlarını kontrol et, **Devam →**'a bas.",
          "**Rakipler** adımında önerilenlerden rakiplerini seç (paketindeki sınıra kadar); eksik olanı ad ve alan adıyla yazıp **Ekle**'ye bas.",
          "**Sorular** adımında konuları seç ve takip edilecek soruları işaretle. İstersen kendi sorunu yazıp **Ekle**'ye bas.",
          "**Kurulum** adımında **İlk site denetimini çalıştır** ve **İlk GEO testini çalıştır** kutularını bırak ya da kaldır, **Projeyi kur**'a tıkla.",
          "Bitince **Panele git** ile Genel Bakış'a ya da **AI raporunu gör** ile ilk GEO raporuna geç.",
        ],
      },
      {
        h: "Başlarken listesi",
        bullets: [
          "Liste **Genel Bakış**'ın en üstünde durur. Her satırdaki düğme seni ilgili araca götürür.",
          "İlk beş adım: **Proje oluştur**, **Site denetimini çalıştır**, **Google sıra takibine kelime ekle**, **Markanı tanıt**, **İlk GEO testini çalıştır**.",
          "Kalan dört adım: **Monitörü otomatiğe al**, **İlk yazını yaz**, **Autoblog kur**, **Siteni bağla**.",
          "Bir adımı yaptığında Epicsem bunu kendisi görür ve satırın üstünü çizer; elle işaretlemen gerekmez.",
          "Dokuz adımın hepsi bitince liste Genel Bakış'tan kalkar.",
        ],
      },
      {
        h: "Sonra nereye?",
        bullets: [
          "Sıradaki işleri tek listede görmek için sol menüden **Yapılacaklar**'a gir.",
          "Marka sesini, hedef kitleni ve rakiplerini tamamlamak için **Proje Ayarları**'nı aç.",
          "Search Console, Keyword Planner ve WordPress gibi servisleri **Bağlantılar**'dan bağla.",
        ],
      },
    ],
    tip: "İlk GEO testi seçtiğin soruları ChatGPT ve Gemini'ye sorar; sonuçları **GEO Görünürlük**'te görürsün.",
    faq: [
      {
        q: "Sihirbazı yarıda bıraktım, baştan mı başlayacağım?",
        a: "Hayır. Adres çubuğundaki bağlantı kurulum oturumunu tutar; sayfayı yenilesen de kaldığın yerden devam eder.",
      },
      {
        q: "Kurulum kotamdan ne düşer?",
        a: "Her yeni site kurulumu kurulum kotandan düşer; paketindeki sınıra kadar kurabilirsin. Aynı site son 7 gün içinde sorunsuz kurulduysa yeniden kurmak ücretsizdir. İlk site denetimi de ücretsizdir.",
      },
      {
        q: "Başlarken listesinde Markanı tanıt neden hâlâ açık?",
        a: "Bu adım, Proje Ayarları'nda Marka açıklaması, Hedef kitle ve Ürün / hizmetler alanlarından en az ikisi dolunca tamamlanır.",
      },
    ],
  },
  {
    slug: "yapilacaklar",
    collection: "Başlarken",
    label: "Yapılacaklar",
    title: "Yapılacaklar nasıl kullanılır?",
    href: "/yapilacaklar",
    blurb: "Site denetimi, sıra takibi ve GEO testlerinden çıkan işleri tek listede gör; en etkili ve en kolay işten başla.",
    overview: [
      "Yapılacaklar; site taramasından, Sıra Takibi'nden ve AI görünürlük testlerinden çıkan işleri tek listede toplar. Liste en etkili ve en kolay işten başlar.",
      "Ne yapacağını bilmediğin her gün buraya bak. Sorunları kod bulur; düzelttiğin sorun bir sonraki taramada görünmezse iş kendiliğinden kapanır.",
    ],
    sections: [
      {
        h: "Listeyi doldurmak",
        steps: [
          "Sol menüden **Yapılacaklar**'a gir.",
          "Liste boşsa **Henüz iş yok** yazar. **Siteyi tara**, **Kelime ekle** ya da **GEO testi** düğmelerinden biriyle araçları çalıştır.",
          "Tarama bitince teknik sorunlar, Sıra Takibi'nde 4-20. sırada duran kelimeler ve GEO testinin önerdiği işler listeye düşer.",
          "Siteyi ara ara yeniden tara; düzelttiğin sorunların işleri böylece kendiliğinden kapanır.",
        ],
      },
      {
        h: "Bir işi okumak",
        bullets: [
          "Soldaki etiket işin kaynağıdır: **Teknik SEO**, **AI erişimi**, **Sıralama**, **Sayfa**, **İçerik**, **Dış kaynak**, **AI Overviews** ya da **GEO**.",
          "İşin başlığına tıkla; neden önemli olduğu ve nasıl yapılacağı açılır.",
          "**Etki** işin getirisini, **Efor** zorluğunu gösterir: yüksek, orta ya da düşük.",
          "Yanındaki süre önerilen zamandır: **Bu hafta**, **Bu ay** ya da **90 gün içinde**. Yüksek etkili ve çok zor olmayan işler **Bu hafta**'ya düşer.",
          "**Aracı aç →** seni işi yapacağın araca götürür.",
          "Sıralama önce **Yapılıyor** işaretli işleri, sonra etkisi yüksek ve eforu düşük olanları gösterir.",
        ],
      },
      {
        h: "İşleri yönetmek",
        steps: [
          "Üstteki sekmelerle süz: **Tümü**, **Teknik**, **On-page**, **Off-page**, **GEO**. Yanındaki sayı o gruptaki açık iş sayısıdır.",
          "Başladığın işte **Yapılıyor**'a bas; bu işler listenin en üstüne çıkar.",
          "Bitirince **Yapıldı ✓**'ye bas.",
          "İlgilenmediğin işi **Gizle** ile listeden kaldır.",
          "Kapananları görmek için en alttaki **Yapılanları göster**'e tıkla; yanlışlıkla kapattığını **Geri aç** ile geri getir.",
        ],
      },
    ],
    tip: "Yaptığın işlerin AI görünürlüğüne etkisini **GEO Görünürlük** → **Aksiyonlar** → **Yapılanların etkisi**'nde görebilirsin.",
    faq: [
      {
        q: "Yapıldı dediğim iş neden yeniden açıldı?",
        a: "Site taramasından gelen işleri tarama doğrular. Sorun bir sonraki taramada hâlâ duruyorsa iş yeniden açılır.",
      },
      {
        q: "İşaretlemeden kapanan işler var, neden?",
        a: "Teknik SEO işi, sorun bir sonraki taramada görünmezse kendiliğinden kapanır. Sıralama işi, kelime Google'da ilk 3'e girince yapıldı sayılır.",
      },
      {
        q: "Liste hangi projeye ait?",
        a: "Sol alttaki proje seçicide seçili olan projenin işleri görünür. Projeyi değiştirince liste de değişir.",
      },
    ],
  },
  {
    slug: "proje-ayarlari",
    collection: "Başlarken",
    label: "Proje Ayarları",
    title: "Proje Ayarları nasıl kullanılır?",
    href: "/project",
    blurb: "Marka bilgilerini, marka sesini, rakipleri ve bilgi bankasını gir; yazma ve GEO araçları bu bilgilerle çalışır.",
    overview: [
      "Proje Ayarları, markanı Epicsem'e tanıttığın yer. Editör, Autoblog, içerik önerileri ve AI asistan buradaki bilgilerle yazar; GEO testi, raporlar ve marka monitörleri buradaki rakip listesini kullanır.",
      "Kurulumdan sonra bir kez gözden geçir, ürünlerin ya da rakiplerin değiştikçe güncelle.",
    ],
    sections: [
      {
        h: "Marka bilgilerini doldurmak",
        steps: [
          "Sol menüde **Yönetim** altından **Proje Ayarları**'na gir.",
          "**Genel** bölümünde **Marka adı**, **Web sitesi**, **İçerik dili** ve **Ülke / pazar**'ı kontrol et. AI testleri seçtiğin ülkeden yapılır.",
          "Boş alanları hızlı doldurmak için sağ üstteki **Siteden doldur**'a tıkla. Ana sayfan okunur, yalnızca boş alanlar doldurulur.",
          "**Marka sesi** bölümünde **Ton** ve **Okura hitap** seç; gerekirse **Ses notları** ve **Kaçınılacaklar** yaz.",
          "**Hedef kitle**, **Ürünler ve avantajlar** ve **Bilgi bankası** bölümlerini doldur. AI, bilgi bankasında yazanı gerçek kabul eder.",
          "**Ürünler ve avantajlar** bölümünde **Çağrı (CTA)** ile yazı sonunda okura ne önerileceğini, **Yazar** ve **Yazar hakkında** ile yazar kutusunu belirle. Yazar boşsa kutu eklenmez.",
          "Alttaki çubukta **Kaydet**'e bas. Değişiklikleri geri almak için **Vazgeç**.",
        ],
      },
      {
        h: "Rakipleri ve alt markaları yönetmek",
        steps: [
          "**Rakipler** bölümünde **+ Rakip ekle**'ye tıkla, rakibin adını ve alan adını yaz (ör. Rakip A, rakip-a.com).",
          "Liste boşsa **Otomatik bul (1 AI sorgusu)** ile rakipleri web aramasından getir.",
          "Bir rakibi çıkarmak için satırdaki **✕**'e bas.",
          "**Alt markalar ve ürün adları** kutusuna markana ait diğer adları virgülle yaz. AI cevabında bunlardan biri geçerse markan anılmış sayılır.",
          "**Kaydet**'e bas.",
        ],
      },
      {
        h: "Takip edilen soruları düzenlemek",
        steps: [
          "Takip edilen AI soruları bu sayfada değil, **GEO Görünürlük**'te tutulur; oraya gir.",
          "**Promptlar** sekmesinden **Prompt kütüphanesi**'ni aç.",
          "Yeni soru için **+ Prompt ekle**'ye tıkla.",
          "Tek bir soruyu test etmek için satırdaki **Çalıştır**'a, silmek için **⋯** → **Sil**'e bas.",
        ],
      },
    ],
    tip: "Başka bir projenin ayarlarına geçmek için sol alttaki proje seçiciden projeyi değiştir.",
    faq: [
      {
        q: "Başlıktaki dolu sayısı ne demek?",
        a: "Marka açıklaması, hedef kitle, ürünler, avantajlar, ses notları ve bilgi bankası alanlarından kaçının dolu olduğunu gösterir.",
      },
      {
        q: "Siteden doldur yazdıklarımı siler mi?",
        a: "Hayır. Yalnızca boş alanları doldurur; ton ve hitabı daha önce seçmediysen onları da önerir. İçerik kotası harcamaz. Kaydetmeden önce kontrol et.",
      },
      {
        q: "Kaç rakip ekleyebilirim?",
        a: "Paketine göre proje başına 3, 5 ya da 10 rakip takip edebilirsin; sınırlar fiyat sayfasında yazar.",
      },
    ],
  },
  {
    slug: "baglantilar",
    collection: "Başlarken",
    label: "Bağlantılar",
    title: "Bağlantılar nasıl kullanılır?",
    href: "/integrations",
    blurb: "Search Console, Google Analytics, SerpApi, Keyword Planner, IndexNow ve WordPress gibi servisleri bağla.",
    overview: [
      "Bağlantılar, dış servisleri Epicsem'e bağladığın yer. Hiçbiri zorunlu değil; bağlı olmayanlarda Epicsem'in ücretsiz yerleşik yöntemi çalışır.",
      "Bazı sayfalar ise bağlantı ister: Google Trafiği için Search Console, Kelime Trendleri için Google Keyword Planner, Google ilk sayfa analizi için SerpApi.",
    ],
    sections: [
      {
        h: "Bir servisi bağlamak",
        steps: [
          "Sol menüde **Yönetim** altından **Bağlantılar**'a gir.",
          "Bağlamak istediğin servisin kartına tıkla; sağda kurulum adımları açılır.",
          "Hesabın ya da anahtarın yoksa **Hesap / anahtar al ↗** ile servisin sitesine git.",
          "İstenen alanları doldur. **(isteğe bağlı)** yazanları boş bırakabilirsin.",
          "**Kaydet ve test et**'e bas. Kartta **Bağlı** görünüyorsa tamam; **Hata** görünüyorsa karttaki mesajı oku ve bilgileri düzelt.",
        ],
      },
      {
        h: "Hangi kart ne işe yarar?",
        bullets: [
          "**Google Analytics ve Search Console**: GA4 ile AI asistanlarından gelen ziyaretçiler; Search Console ile **Google Trafiği** sayfası.",
          "**SerpApi**: Google ilk sayfa analizi ve günlük sıra kontrolü. **Google Keyword Planner**: gerçek aylık arama hacmi, rekabet ve **Kelime Trendleri**. **SerpBear**: kendi SerpBear sunucundaki kelimeleri Sıra Takibi'ne aktarır.",
          "**IndexNow**: yeni ve güncellenen sayfaları Bing ve Yandex gibi arama motorlarına hemen bildirir. **Bing Webmaster Tools**: Bing'deki tıklama, gösterim ve sorgular.",
          "**PageSpeed Insights**: gerçek kullanıcı hız verisi. **ogimg**: hazır şablonlu paylaşım görselleri.",
        ],
      },
      {
        h: "Search Console ve GA4'ü bağlamak",
        steps: [
          "**Google Trafiği** sayfasını aç, oradaki servis hesabı e-postasını **Kopyala** ile al.",
          "Search Console'da **Ayarlar** → **Kullanıcılar ve izinler**'den bu e-postayı **Kısıtlı** kullanıcı olarak ekle. GA4 için **Mülk erişim yönetimi**'nden **Görüntüleyici** olarak ekle.",
          "**Google Analytics ve Search Console** kartında **GA4 mülk kimliği** ya da **Search Console sitesi** alanını (ikisini de olur) doldur, **Kaydet ve test et**'e bas.",
        ],
      },
      {
        h: "WordPress'i bağlamak",
        steps: [
          "**Siten** bölümünde **Yayın hedefleri**'ne tıkla, **+ Site bağla**'ya bas ve **WordPress**'i seç.",
          "**Etiket**, **Site adresi**, **WordPress kullanıcı adı** ve **Uygulama parolası**'nı gir. Uygulama parolasını WordPress'te Kullanıcılar → Profil → Uygulama Parolaları'ndan oluştur; gerçek giriş parolan değil.",
          "**Bağlantıyı test et**'e, sonra **Kaydet**'e bas.",
        ],
      },
    ],
    warn: "Bağlantılar hesabına bağlıdır, projeye değil: Search Console kartına tek site yazılır ve **Google Trafiği** o siteyi gösterir.",
    faq: [
      {
        q: "Bağlantı kurmak zorunda mıyım?",
        a: "Hayır. Bağlı olmayan servislerde ücretsiz yerleşik yöntem çalışır. Ama Google Trafiği Search Console olmadan, Kelime Trendleri Keyword Planner olmadan açılmaz.",
      },
      {
        q: "SerpApi kartında Sistem anahtarı yazıyor, ne demek?",
        a: "Epicsem'in ortak SerpApi anahtarı kullanılıyor demek. Kendi anahtarını girersen seninki kullanılır.",
      },
      {
        q: "Anahtarımı nasıl değiştirir ya da silerim?",
        a: "Kartı aç; kayıtlı anahtarın yalnızca son 4 hanesi görünür. Yenisini yazıp Kaydet ve test et'e bas. Tamamen kaldırmak için Bağlantıyı kaldır'a tıkla.",
      },
    ],
  },
  {
    slug: "anahtar-kelime-planlayici",
    collection: "Kelime ve Trafik",
    label: "Anahtar Kelime Planlayıcı",
    title: "Anahtar Kelime Planlayıcı nasıl kullanılır?",
    href: "/keywords",
    blurb: "Bir kelimeden Google önerileriyle yüzlerce kelime ve soru çıkar; niyete, zorluğa ve konu kümelerine göre hedefini seç.",
    overview: [
      "Anahtar Kelime Planlayıcı, yazdığın kelime için Google'ın gerçek arama önerilerini toplar, kelimeleri niyete göre ayırır ve benzerlerini konu kümelerinde birleştirir. Temel arama ücretsizdir, yapay zekâ kullanmaz.",
      "Yeni yazı planlarken, sıra takibine kelime seçerken ya da sitende hangi konuların eksik olduğunu görmek istediğinde kullan.",
    ],
    sections: [
      {
        h: "Kelime aramak",
        steps: [
          "Sol menüden **Anahtar Kelime Planlayıcı**'ya gir.",
          "Arama kutusuna bir kelime yaz (ör. örnek bir kelime). Kutunun altında projenin konuları çıkıyorsa birine tıklayarak da başlayabilirsin.",
          "Yanındaki listeden ülke ve dili seç, ör. **Türkiye · Türkçe**.",
          "**Kelime bul**'a tıkla. Tarama 10-20 saniye sürer.",
        ],
      },
      {
        h: "Sonuçları okumak",
        bullets: [
          "Üstteki **Toplam fikir**, **Soru**, **Ticari**, **Karşılaştırma** ve **Yerel** kartları listeyi niyete göre süzer.",
          "**Zorluk**: **Kolay**, **Orta** ya da **Zor**. Kelime uzunluğu, niyet ve reklam rekabetinden hesaplanır; Google sonuçlarına bakılmaz.",
          "**Popülerlik**: kelimenin kaç farklı sorguda önerildiği, arama hacmi değil. Google Keyword Planner bağlıysa yerine **Aylık arama** ve **Rekabet** gelir.",
          "**Konu kümeleri**: benzer kelimeler bir arada. Kümeye tıklayınca liste süzülür; her küme bir yazı olabilir.",
          "**İçerik haritası** her kümenin sitende karşılığı olup olmadığını gösterir: **Sayfa yok**, **Yamyamlık**, **Taslakta**, **Sayfa var**.",
        ],
      },
      {
        h: "Kelimeleri kullanmak",
        steps: [
          "Bir kelimenin yanındaki **Google analizi** ile ilk 10 sonucu aç ya da **Yazı yaz** ile editöre geç.",
          "İstediğin kelimeleri soldaki kutucuklarla seç.",
          "**Sıralama takibine ekle** ile günlük sıralarını izlemeye al ya da **Autoblog'a ekle** ile otomatik yazı kuyruğuna koy. Listeyi Excel'e almak için **Kopyala**'ya bas.",
          "Konu planı ve AI soruları için **AI ile analiz et**'e tıkla; açılan panelde soruları işaretleyip **GEO takibine ekle** düğmesine bas.",
          "Hangi kelimelerin kazanılabilir olduğunu görmek için **Kelime agent'ı** kartında **Agent'ı çalıştır**'a tıkla.",
        ],
      },
    ],
    warn: "**Google analizi** için SerpApi, **Aylık arama** sütunu için Google Keyword Planner bağlantısı gerekir; ikisi de **Bağlantılar**'da.",
    tip: "Seçtiğin kelimelerin aylık dağılımını ve mevsimselliğini **Kelime Trendleri**'nde görebilirsin.",
    faq: [
      {
        q: "Popülerlik ile arama hacmi aynı şey mi?",
        a: "Hayır. Popülerlik, kelimenin kaç farklı Google sorgusunda önerildiğini gösteren kaba bir sinyaldir. Gerçek aylık arama için Google Keyword Planner'ı Bağlantılar'dan bağla.",
      },
      {
        q: "AI ile analiz et ve Kelime agent'ı kota harcar mı?",
        a: "Evet. Temel kelime araması ücretsizdir; bu iki özellik ise kartlarında yazdığı kadar AI sorgusu kullanır. Paketindeki sınıra kadar çalıştırabilirsin.",
      },
      {
        q: "İçerik haritası neden çıkmadı?",
        a: "Harita için bir proje seçili olmalı ya da alan adı yazılmalı. Sitenin sayfaları okunamadıysa (sitemap yok ya da bot koruması) karşılaştırma yapılamaz; bütün site denetimi çalıştırınca harita çıkar.",
      },
    ],
  },
  {
    slug: "kelime-trendleri",
    collection: "Kelime ve Trafik",
    label: "Kelime Trendleri",
    title: "Kelime Trendleri nasıl kullanılır?",
    href: "/kelime-trendleri",
    blurb: "Kelimelerin son 12 ay aylık Google arama hacmini gör: zirve ve dip ay, mevsimsellik ve son 3 aydaki değişim.",
    overview: [
      "Kelime Trendleri, kelimelerin son 12 ayda Google'da ayda kaç kez arandığını gösterir. Hangi ay zirve, hangi ay dip, son 3 ayda artıyor mu, tek bakışta görürsün.",
      "Mevsimsel konularda içeriği zirveden önce yayınlamak ve eski yazıları doğru ayda güncellemek için kullan. Veri Google Keyword Planner'dan gelir.",
    ],
    sections: [
      {
        h: "Trend sorgulamak",
        steps: [
          "Sol menüden **Kelime Trendleri**'ne gir.",
          "**Kelimeler** kutusuna en fazla 10 kelime yaz; virgülle ayır ya da her satıra bir tane koy.",
          "**Trendi göster**'e tıkla. Her kelime için ayrı bir kart açılır.",
          "Kelimeleri karşılaştırmak istiyorsan hepsini aynı sorguda gönder; kartlar alt alta gelir, zirve aylarını yan yana okursun.",
        ],
      },
      {
        h: "Sonuçları okumak",
        bullets: [
          "Kartın başlığında kelime ve **Aylık ortalama** arama sayısı yazar.",
          "Çubuklar son 12 ayın aylık aramasını gösterir. Çubuğun üstüne gelince ay ve arama sayısı görünür.",
          "**Zirve** en çok arandığı ay, **Dip** en az arandığı aydır.",
          "**Son 3 ay**: son üç ayın toplamının önceki üç aya göre yüzde değişimi. Yeşil artış, kırmızı düşüştür.",
          "**Mevsimsel** etiketi, zirve ay dip ayın en az iki katı arandığında çıkar. Bu kelimelerde yazını zirve ayından önce yayınla.",
        ],
      },
      {
        h: "Keyword Planner'ı bağlamak",
        steps: [
          "Sayfadaki **Google Ads'i bağla** bağlantısına tıkla ya da **Bağlantılar**'a git.",
          "**Arama verisi** altındaki **Google Keyword Planner** kartını aç.",
          "Paneldeki adımları izleyip **Developer token**, **OAuth Client ID**, **OAuth Client Secret**, **Refresh token** ve **Müşteri kimliği (Customer ID)** alanlarını doldur.",
          "**Kaydet ve test et**'e bas, sonra **Kelime Trendleri**'ne dön.",
        ],
      },
    ],
    warn: "Bu sayfa Google Keyword Planner bağlantısı ister; bağlı değilse **Trendi göster** düğmesi kapalı kalır. Google'ın developer token onayı birkaç gün sürebilir.",
    tip: "Hangi kelimeye bakacağını bilmiyorsan önce **Anahtar Kelime Planlayıcı**'da fikir topla.",
    faq: [
      {
        q: "Başka bir ülke için trend görebilir miyim?",
        a: "Şu an sayfa Türkiye ve Türkçe için sorgular. Başka pazarlardaki kelime fikirleri için Anahtar Kelime Planlayıcı'daki ülke ve dil seçimini kullan.",
      },
      {
        q: "Veri dönmedi yazıyor, neden?",
        a: "Google bu kelimeler için aylık hacim vermedi. Yazımı kontrol et ya da daha genel bir kelime dene.",
      },
      {
        q: "Kelime Trendleri AI sorgusu harcar mı?",
        a: "Hayır, veri Keyword Planner'dan ücretsiz gelir. Kısa sürede çok sorgu atarsan Çok fazla sorgu uyarısı çıkar; biraz bekleyip tekrar dene.",
      },
    ],
  },
  {
    slug: "google-trafigi",
    collection: "Kelime ve Trafik",
    label: "Google Trafiği",
    title: "Google Trafiği nasıl kullanılır?",
    href: "/search-console",
    blurb: "Search Console verisiyle Google'dan gelen tıklama ve gösterimleri, hızlı kazanımları ve birbiriyle yarışan sayfaları gör.",
    overview: [
      "Google Trafiği, Search Console verinle sitene Google'dan ne kadar trafik geldiğini gösterir: tıklama, gösterim, tıklama oranı ve ortalama sıra. Hangi sorgu ve sayfaların trafik getirdiğini, nerede kolay kazanç olduğunu görürsün.",
      "Haftalık kontrolde ve hangi sayfayı güncelleyeceğine karar verirken kullan.",
    ],
    sections: [
      {
        h: "Search Console'u bağlamak",
        steps: [
          "Sol menüden **Google Trafiği**'ne gir. Bağlı değilse **Search Console'u bağla** kartı açılır.",
          "Karttaki e-postayı **Kopyala** ile al.",
          "Search Console'da **Ayarlar** → **Kullanıcılar ve izinler**'e git, e-postayı **Kısıtlı** kullanıcı olarak ekle.",
          "**Bağlantılar**'da **Google Analytics ve Search Console** kartını aç, **Search Console sitesi** alanına mülkünü yaz (ör. sc-domain:siteniz.com ya da https://www.siteniz.com/).",
          "**Kaydet ve test et**'e bas, sonra **Google Trafiği**'ne dön.",
        ],
      },
      {
        h: "Rakamları okumak",
        bullets: [
          "Sağ üstten dönemi seç: **Son 7 gün**, **Son 28 gün** ya da **Son 90 gün**.",
          "**Tıklama**, **Gösterim**, **Tıklama oranı** ve **Ortalama sıra** kartları, aynı uzunluktaki önceki döneme göre değişimi de yazar. Sırada düşen sayı iyidir.",
          "**Günlük tıklama** grafiğinde çubuğun üstüne gelince o günün tıklama ve gösterimi görünür.",
          "**En çok trafik getiren sorgular** ve **En çok trafik getiren sayfalar** tabloları ilk 50 satırı gösterir.",
          "**Markalı ve markasız aramalar**: sorguda marka adın geçenlerle geçmeyenleri ayırır. Markasız trafik, seni henüz tanımayanların bulduğu trafiktir.",
        ],
      },
      {
        h: "Fırsatları değerlendirmek",
        steps: [
          "**Hızlı kazanımlar** tablosuna bak: 4-20. sırada çok gösterim alan sorgular burada.",
          "Bir sorgu seç ve **SERP Analizi**'nde ilk 10'un işlediği alt başlıklara bak; eksikleri sayfana ekle.",
          "Sorguyu **Sıra Takibi**'ne ekle, sayfayı güncelledikten sonra sıranı izle.",
          "**Birbiriyle yarışan sayfalar** listesinde her sorgu için bir ana sayfa seç; diğerlerinden ona link ver ya da birleştir.",
        ],
      },
    ],
    warn: "Bu sayfa Search Console bağlantısı ister: servis hesabı e-postasını Search Console'a **Kısıtlı** kullanıcı olarak ekle ve siteni **Bağlantılar**'a yaz.",
    tip: "Google'daki sıralarını her gün izlemek için **Sıra Takibi**'ni kullan.",
    faq: [
      {
        q: "Neden dünün verisi yok?",
        a: "Search Console verisi yaklaşık 2 gün geriden gelir; dönem buna göre hesaplanır. Sayfa aynı veriyi 1 saat boyunca önbellekten gösterir.",
      },
      {
        q: "Birden çok projem var, hangi site görünüyor?",
        a: "Bağlantılar'daki karta yazdığın Search Console sitesi görünür; seçili projeye göre değişmez. Site adı ve tarih aralığı kartların üstünde yazar.",
      },
      {
        q: "Markalı ve markasız toplamı neden üstteki tıklamadan az?",
        a: "Google bazı sorguları gizlilik için göstermez. Bu yüzden sorgu bazlı toplamlar üstteki tıklama sayısından az olabilir.",
      },
    ],
  },
  {
    slug: "sira-takibi",
    collection: "Sıralama ve AI",
    label: "Sıra Takibi",
    title: "Sıra Takibi nasıl kullanılır?",
    href: "/rankings",
    blurb: "Kelimelerinin Google'daki sırasını her gün kontrol et; düşen kelimeleri ve neden düştüklerini gör.",
    overview: [
      "Sıra Takibi, eklediğin kelimelerde sitenin Google'daki sırasını günde bir kez otomatik kontrol eder.",
      "Hangi kelimede yükseldiğini, hangisinde düştüğünü ve düşüşte seni kimin geçtiğini tek ekranda görürsün. Yeni bir yazı yayınladıktan ya da sayfanı güncelledikten sonra etkisini izlemek için kullan.",
    ],
    sections: [
      {
        h: "Kelime eklemek",
        steps: [
          "Sol menüden **Sıra Takibi**'ne gir.",
          "Sağ üstteki **Kelime ekle**'ye tıkla.",
          "**Site** alanını kontrol et; seçili projenin alan adı hazır gelir.",
          "**Kelimeler (her satıra bir tane)** kutusuna takip etmek istediğin kelimeleri yaz. **Projenden öneriler** çıkarsa tek tek ekle ya da **Hepsini ekle**'ye bas.",
          "**Ekle**'ye tıkla.",
          "İlk sırayı hemen görmek için **Şimdi kontrol et**'e bas; basmazsan kelimeler günlük taramada kontrol edilir.",
        ],
      },
      {
        h: "Sonuçları okumak",
        bullets: [
          "Üstteki kutular: **Ortalama sıra**, **İlk 3**, **İlk sayfa (1–10)**, **Yükselen** ve **Düşen**. Yükselen ve düşen, bir önceki kontrole göre sayılır.",
          "**Sıra**: kelimenin Google'daki yeri. 10+ ilk 10'da olmadığın anlamına gelir; Google bir aramada en fazla 10 sonuç verdiği için daha aşağısı görünmez.",
          "**Değişim**: bir önceki kontrole göre kaç sıra yükseldiğin (▲) ya da düştüğün (▼).",
          "**KD**: kelimenin zorluğu (**Kolay**, **Orta**, **Zor**). İlk 10'daki sitelerin gücünden hesaplanır.",
          "**Son 60 gün** sıranın küçük grafiğidir; **Sıralanan sayfa** o kelimede Google'da çıkan sayfanı gösterir.",
          "Listeyi **Tümü**, **İlk 10**, **Yükselen**, **Düşen** ve **İlk 10'da değil** filtreleriyle daralt; tek bir kelimeyi **Kelime ara…** kutusuyla bul.",
        ],
      },
      {
        h: "Düşüşün nedenini görmek",
        steps: [
          "Üstteki **Düşenler · son 14 gün** kutusuna bak; ilk 10'dan çıkan ya da 3 ve daha fazla sıra kaybeden kelimeler burada listelenir.",
          "Kelimenin yanındaki **Neden?**'e ya da tablodaki satıra tıkla.",
          "Açılan panelde **Neden?** bölümünü oku: kaç sıra düştüğün, üstüne yeni giren ve seni geçen siteler yazar.",
          "**Google'da şu an ilk 10** listesinde senin sayfanı ve rakiplerin eski ve yeni sırasını karşılaştır.",
          "Panelde **İnsanlar şunu da soruyor** soruları varsa bunları sayfanda cevapla.",
          "Sayfan ilk 10'daysa **Sayfayı denetle**'ye, değilse **Bu kelimeye yazı yaz**'a tıkla.",
        ],
      },
    ],
    tip: "Kelime bulmak için **Anahtar Kelime Planlayıcı**'da kelimeleri seçip **Sıralama takibine ekle**'ye basabilirsin.",
    warn: "Kelimeler paketindeki sınıra kadar taranır. Sınırı aşan, en son eklenen kelimelerde **Paket sınırı dışında · taranmıyor** yazar.",
    faq: [
      {
        q: "Sıralar ne sıklıkla güncelleniyor?",
        a: "Her kelime günde bir kez otomatik kontrol edilir. Beklemek istemezsen Şimdi kontrol et ile elle de kontrol edebilirsin; elle kontrol saatte en fazla 6 kez yapılabilir.",
      },
      {
        q: "Neden? bölümünde karşılaştırma yok, neden?",
        a: "Açıklama son iki kontroldeki Google ilk 10'unu karşılaştırır. Kelimeyi yeni eklediysen bir sonraki kontrolden sonra karşılaştırma çıkar; o zamana kadar sadece bugünkü ilk 10 görünür.",
      },
      {
        q: "Sıra Takibi AI Overview'u da gösteriyor mu?",
        a: "Hayır, sıra kontrolünde aramada AI Overview çıkıp çıkmadığı kaydedilmez. Bir kelimede AI Overview olup olmadığını görmek için SERP Analizi'ni kullan.",
      },
    ],
  },
  {
    slug: "serp-analizi",
    collection: "Sıralama ve AI",
    label: "SERP Analizi",
    title: "SERP Analizi nasıl kullanılır?",
    href: "/serp",
    blurb: "Bir kelimede Google'ın ilk sayfasını oku: içerik uzunluğu, ortak alt konular, sorular ve AI Overview.",
    overview: [
      "SERP Analizi, yazdığın kelimede Google'ın ilk sayfasındaki sonuçları okur: sayfalar ne kadar uzun, hangi alt başlıkları işliyor, SSS ve tablo kullanıyor mu, aramada AI Overview çıkıyor mu.",
      "Bir kelimeye yazı yazmadan ya da mevcut sayfanı güncellemeden önce kullan; rakiplerin neyi ortak işlediğini ve kullanıcıların ne sorduğunu görürsün.",
    ],
    sections: [
      {
        h: "Analiz başlatmak",
        steps: [
          "Sol menüden **SERP Analizi**'ne gir.",
          "Kutuya hedeflediğin kelimeyi yaz.",
          "**Analiz et**'e tıkla.",
          "Sonucu bekle; ilk sonuçlar ve sayfaları okunurken 15–30 saniye sürebilir.",
          "Başka bir kelimeye bakmak için kutudaki kelimeyi değiştirip yeniden **Analiz et**'e bas.",
        ],
      },
      {
        h: "Sonuçları okumak",
        bullets: [
          "**Ort. kelime**: ilk sonuçlardaki sayfaların ortalama kelime sayısı. Yazının uzunluğu için referans al.",
          "**SSS olan** ve **Tablo olan**: ilk sonuçların yüzde kaçında SSS bölümü ve tablo olduğu.",
          "**AI Overview**: Google bu aramada AI özeti gösteriyor mu (**Var** ya da **Yok**).",
          "**Rakiplerin ortak alt konuları**: ilk sayfaların alt başlıklarında tekrar eden konular; yanındaki sayı kaç sayfada geçtiğini gösterir.",
          "**Kullanıcılar şunu da soruyor**: Google'daki soru kutusu. Bu soruları yazında cevapla.",
          "**İlk sonuçlar**: her sayfanın sırası, kelime sayısı, H2 sayısı, SSS ve tablo durumu. Yeterince uzun sayfalarda sağda AI alıntılanabilirlik puanı çıkar; yeşil iyi, sarı orta, kırmızı zayıf.",
          "**İlgili aramalar**: birine tıklarsan o kelime analiz edilir.",
        ],
      },
      {
        h: "Analizden yazıya geçmek",
        steps: [
          "Sonuç kutularının altındaki **Bu yapıyla Editörde yaz**'a tıkla.",
          "Editörün rakiplerin ortak alt konuları, **Kullanıcılar şunu da soruyor** soruları (SSS olarak) ve ortalama kelime sayısıyla açıldığını kontrol et.",
          "Taslağı kendi bilgilerin ve örneklerinle tamamla.",
          "Yazıyı yayınladıktan sonra kelimeyi **Sıra Takibi**'ne ekle ve Google'daki sırasını izle.",
        ],
      },
    ],
    tip: "Rakibin önde olduğu kelimeleri bulmak için önce **Rakip Kıyaslama**'ya bak, sonra o kelimeyi burada analiz et.",
    faq: [
      {
        q: "Hangi ülkenin Google sonuçları analiz ediliyor?",
        a: "SERP Analizi sayfası Google Türkiye sonuçlarını okur. Başka bir pazar için Anahtar Kelime Planlayıcı'da pazarı seçip kelimeye tıkla; aynı analiz o pazarda açılır.",
      },
      {
        q: "Analiz sonuçları kaydediliyor mu?",
        a: "Hayır. Sonuç sayfada kaldığın sürece görünür; sayfadan çıkarsan kelimeyi yeniden analiz etmen gerekir.",
      },
      {
        q: "Saatlik analiz sınırına ulaştım uyarısı ne demek?",
        a: "Bir saatte yapılabilecek SERP analizi sayısı sınırlı. Bir süre bekleyip tekrar dene.",
      },
    ],
  },
  {
    slug: "serp-sensoru",
    collection: "Sıralama ve AI",
    label: "SERP Sensörü",
    title: "SERP Sensörü nasıl kullanılır?",
    href: "/serp-sensoru",
    blurb: "Takip ettiğin kelimelerde Google ilk 10'unun günden güne ne kadar değiştiğini gör; düşüş Google'dan mı, senden mi anla.",
    overview: [
      "SERP Sensörü, Sıra Takibi'ndeki kelimelerinde Google'ın ilk 10 sonucunun bir günden diğerine ne kadar değiştiğini 0 ile 10 arasında bir puanla gösterir. 0 sonuçların aynı kaldığını, 10 ilk 10'un tamamen yenilendiğini anlatır.",
      "Sıran düştüğünde önce buraya bak: herkesin sırası birden oynadıysa sebep büyük ihtimalle bir Google güncellemesidir, senin sayfan değil. Ek arama harcamaz; Sıra Takibi'nin kayıtlarını kullanır.",
    ],
    sections: [
      {
        h: "Sensörü açmak",
        steps: [
          "Sol alttaki proje seçiciden siteni seç.",
          "**Sıra Takibi**'ne bu sitenin kelimelerini ekle.",
          "En az iki günlük kontrolün birikmesini bekle.",
          "Sol menüden **SERP Sensörü**'ne gir.",
        ],
      },
      {
        h: "Sonuçları okumak",
        bullets: [
          "**Son gün**: son günün dalgalanma puanı ve seviyesi (**Sakin**, **Hareketli** ya da **Çok hareketli**).",
          "**30 gün ortalaması**: son 30 günün ortalama puanı; altında kaç kelimeden hesaplandığı yazar.",
          "**AI Overview çıkan kelime**: son kontrolde AI Overview gösterilen kelimelerin oranı. Sıra kontrolü bu bilgiyi kaydetmediyse boş kalır; AI Overview'u kelime kelime görmek için **SERP Analizi**'ni kullan.",
          "**Günlük dalgalanma**: her çubuk bir gün. Yeşil sakin (0-2), sarı hareketli (2-5), kırmızı çok hareketli (5+). Çubuğun üstüne gelince gün ve kelime sayısı görünür.",
          "**Kelime bazında son değişim**: son iki kontrol arasında en çok oynayan kelimeler üstte. **Girdi** ilk 10'a yeni giren, **Çıktı** ilk 10'dan düşen siteleri gösterir.",
        ],
      },
      {
        h: "Düşüşü yorumlamak",
        bullets: [
          "Sensör kırmızı ve birçok kelimede sonuçlar oynamışsa sebep büyük ihtimalle Google güncellemesidir. Sayfanı hemen değiştirmeden önce sıraların oturmasını izle.",
          "Sensör sakin ama senin sıran düşmüşse sorun büyük ihtimalle sayfanda ya da bir rakip öne geçmiştir. **Sıra Takibi**'nde kelimeye tıklayıp **Neden?** bölümüne bak.",
          "Bir kelimenin **Girdi** listesinde sürekli aynı site görünüyorsa onu **Rakip Kıyaslama**'da rakip olarak ekle.",
        ],
      },
    ],
    warn: "Sensör yalnızca **Sıra Takibi**'ndeki kelimelerden hesaplanır. Kelime yoksa ya da sadece bir kontrol varsa grafik boş kalır.",
    faq: [
      {
        q: "Sensör ek arama ya da kredi harcıyor mu?",
        a: "Hayır. Sıra Takibi'nin her gün kaydettiği Google ilk 10'unu bir önceki günle karşılaştırır; ayrıca arama yapmaz.",
      },
      {
        q: "Neden Karşılaştırmak için en az iki kontrol gerekli yazıyor?",
        a: "Puan iki kontrol arasındaki farktan hesaplanır. Kelimeleri ekledikten sonra ikinci günlük kontrol bittiğinde grafik dolmaya başlar.",
      },
      {
        q: "Puan nasıl hesaplanıyor?",
        a: "İlk 10'daki her sonucun iki kontrol arasındaki sıra farkı toplanır ve 0-10 aralığına çevrilir. İlk 10'un dışına çıkan sonuç 11. sırada sayılır. Günlük puan, o gün kontrol edilen kelimelerin ortalamasıdır.",
      },
    ],
  },
  {
    slug: "rakip-kiyaslama",
    collection: "Sıralama ve AI",
    label: "Rakip Kıyaslama",
    title: "Rakip Kıyaslama nasıl kullanılır?",
    href: "/rakip-kiyaslama",
    blurb: "Takip ettiğin kelimelerde rakiplerinle Google sıranı karşılaştır: ilk 3, ilk 10, ortalama sıra ve tahmini tıklama payı.",
    overview: [
      "Rakip Kıyaslama, Sıra Takibi'ndeki kelimelerinde sen ve rakiplerinin Google'da nerede olduğunu yan yana koyar: kaç kelimede ilk 3'te ve ilk 10'dasınız, ortalama sıranız ve tahmini tıklama payınız.",
      "Hangi kelimelerde rakibin önde olduğunu görmek ve önce hangi sayfayı güçlendireceğine karar vermek için kullan. Ek arama harcamaz; Sıra Takibi'nin son kontrolündeki ilk 10'u kullanır.",
    ],
    sections: [
      {
        h: "Kıyaslamayı hazırlamak",
        steps: [
          "Sol alttaki proje seçiciden siteni seç.",
          "**Sıra Takibi**'ne bu sitenin kelimelerini ekle ve ilk kontrolü bekle.",
          "**Proje Ayarları**'na git, **Rakipler** bölümünde **+ Rakip ekle** ile rakiplerini gir ve kaydet. Eklemediysen kıyaslama sayfasında **Rakip eklenmemiş** kutusu çıkar.",
          "Sol menüden **Rakip Kıyaslama**'ya gir.",
        ],
      },
      {
        h: "Tabloları okumak",
        bullets: [
          "**Görünürlük karşılaştırması**: her site için **İlk 3**, **İlk 10**, **Ort. sıra** ve **Tahmini tıklama payı**. Senin satırında (sen) yazar.",
          "**Tahmini tıklama payı** sıraya göre ortalama tıklama oranıyla hesaplanır. Gerçek trafik değil, bu kelime setindeki payının tahminidir.",
          "**Rakibin önde olduğu kelimeler**: rakibin senden yukarıda olduğu kelimeler ve iki tarafın sırası. Önce bunlarla başla.",
          "**Kelime kelime sıralar**: her kelimede her sitenin son kontroldeki sırası. Tire, o sitenin ilk 10'da olmadığını gösterir; ilk 3 yeşil ve kalın yazılır.",
        ],
      },
      {
        h: "Yeni rakip eklemek",
        steps: [
          "Sayfanın altındaki **Kelimelerinde sık çıkan diğer siteler** listesine in.",
          "Gerçek arama rakibin olan siteyi bul; yanında kaç kelimede çıktığı ve en iyi sırası yazar.",
          "**Rakip ekle**'ye tıkla; site projenin rakiplerine eklenir ve tablolar yenilenir.",
          "Yeni rakibin hangi kelimelerde önde olduğunu **Rakibin önde olduğu kelimeler** listesinde kontrol et.",
        ],
      },
    ],
    tip: "Rakibin önde olduğu bir kelimeyi **SERP Analizi**'nde aç; rakip sayfanın uzunluğunu ve alt konularını kendi sayfanla karşılaştır.",
    warn: "Kıyaslama yalnızca **Sıra Takibi**'ndeki kelimeleri ve Google'ın ilk 10'unu kapsar; 10'dan aşağıdaki sıralar görünmez.",
    faq: [
      {
        q: "Rakiplerin sırası için ayrıca kelime eklemem gerekiyor mu?",
        a: "Hayır. Senin kelimelerin kontrol edilirken Google'ın ilk 10'u kaydedilir; rakiplerin sırası oradan okunur. Rakibi projeye eklemen yeterli.",
      },
      {
        q: "Tahmini tıklama payı gerçek trafiğim mi?",
        a: "Hayır. Her sıranın ortalama tıklama oranıyla hesaplanan bir tahmin. Sadece bu kelime setinde kimin daha çok tıklama alabileceğini kıyaslamak için kullan.",
      },
      {
        q: "Veriler ne zaman güncelleniyor?",
        a: "Sıra Takibi kelimeleri her gün kontrol ettikçe kıyaslama da güncellenir. Sayfanın üstünde son kontrol tarihi yazar.",
      },
    ],
  },
  {
    slug: "geo-gorunurluk",
    collection: "Sıralama ve AI",
    label: "GEO Görünürlük",
    title: "GEO Görünürlük nasıl kullanılır?",
    href: "/geo",
    blurb: "Markanın ChatGPT, Gemini ve Google AI Overviews cevaplarında anılıp anılmadığını, kaçıncı sırada ve hangi kaynaklarla geçtiğini ölç.",
    overview: [
      "GEO Görünürlük, müşterilerinin AI'a sorabileceği soruları (prompt) ChatGPT, Gemini ve Google AI Overviews'a sorar ve markanın cevaplarda geçip geçmediğini ölçer.",
      "Görünürlüğünü, rakiplere göre payını, kaçıncı sırada anıldığını, AI'ın markandan nasıl bahsettiğini ve hangi kaynaklara baktığını gösterir. Otomatik izlemeyi açarsan aynı sorular düzenli sorulur ve trend oluşur.",
    ],
    sections: [
      {
        h: "İlk testi çalıştırmak",
        steps: [
          "Sol menüden **GEO Görünürlük**'e gir.",
          "Sağ üstteki **Yeni test**'e tıkla.",
          "Kutuya sitenin adresini yaz (ör. siteniz.com).",
          "**Analizi başlat**'a tıkla. Site taranır, marka profili ve rakipler çıkarılır, sorular yazılır ve AI motorlarına sorulur.",
          "Her şeyi kendin seçmek istersen aynı paneldeki **sihirbazla kur** bağlantısını kullan.",
        ],
      },
      {
        h: "Soruları ve motorları düzenlemek",
        steps: [
          "Sağ üstteki **Ayarlar**'a tıkla.",
          "**Markanız** bölümünde marka adını ve alan adını kontrol et; **Rakipler (opsiyonel)** bölümünde **+ Rakip ekle** ile rakip gir.",
          "**Promptlar (satır satır)** kutusuna her satıra bir soru yaz. Satırı Konu: soru şeklinde yazarsan sonuçlarda konu kırılımı çıkar; fikir için **Prompt öner**'e bas.",
          "**Motorlar** bölümünden ölçülecek motorları, **Hangi ülkeden sorulsun** listesinden pazarı seç.",
          "Alttaki soru × motor sayısını kontrol edip **Testi çalıştır**'a tıkla.",
        ],
      },
      {
        h: "Sonuçları okumak",
        bullets: [
          "**Görünürlük**: AI cevaplarının yüzde kaçında markanın anıldığı.",
          "**Share of Voice**: takip edilen markaların toplam anılmaları içinde senin payın.",
          "**Ort. pozisyon**: anıldığın cevaplarda kaçıncı sırada geçtiğin; düşük daha iyi.",
          "**Duygu**: AI'ın markanı ne kadar olumlu anlattığı (0-100).",
          "**Tüm motorlar** ya da tek bir motor seçerek filtrele; **Son test**, **7 gün ort.** ve **30 gün ort.** ile dönemi değiştir. **Görünürlük trendi** için en az iki test gerekir.",
          "**Rakipler ve kaynaklar** sekmesindeki **Kaynaklar**, AI'ın cevap verirken baktığı siteleri gösterir. **Önce bu sitelere odaklan** listesi, rakibin anılıp senin anılmadığın cevaplarda bakılan sitelerdir.",
          "**Aksiyonlar** sekmesindeki **Yapılacaklar** ve **Fırsatlar**, görünürlüğünü artıracak işleri ve senin geçmediğin soruları listeler.",
        ],
      },
      {
        h: "Otomatik izlemeyi açmak (Marka monitörü)",
        steps: [
          "İlk test bitince sayfanın üstündeki **Otomatik izleme kapalı** şeridini bul.",
          "**İzlemeyi başlat**'a tıkla. Kaybettiğin ve rakibin önde olduğu en önemli sorular seçilir; her çalışmada aynı sorular sorulur.",
          "Gerekirse izlenen soru sayısını değiştir; son testte sorulandan fazlası seçilemez.",
          "Ara vermek istersen **Duraklat**'a bas. Son testi ve izleme durumunu **Genel Bakış**'taki **Marka monitörü** kartında da görürsün.",
        ],
      },
    ],
    tip: "Sonuçları müşteriye göstermek için sağ üstteki **Rapor**'a tıkla.",
    warn: "Her test ve her otomatik çalışma soru × motor kadar AI motor sorgusu harcar. Sorgular paketindeki sınıra kadar kullanılır ve her ayın başında sıfırlanır.",
    faq: [
      {
        q: "Hangi AI motorları ölçülüyor?",
        a: "ChatGPT, Gemini ve Google AI Overviews. Bir motor testte cevap vermezse başlıkta o testte ölçülemediği yazar ve sonuçlar cevap veren motorlara göre hesaplanır.",
      },
      {
        q: "Sonuçlar neden testten teste değişiyor?",
        a: "AI cevapları her soruşta biraz farklı olabilir; az sayıda cevapla ölçülen değerler gürültülüdür. Otomatik izlemeyi aç ve 7 gün ya da 30 gün ortalamasına bak.",
      },
      {
        q: "Sorular ne sıklıkla ölçülüyor?",
        a: "Otomatik izleme açıksa haftada bir. Arada istediğin an Yeni test ile elle de ölçebilirsin; elle testler AI sorgu hakkından düşer.",
      },
    ],
  },
  {
    slug: "site-denetimi",
    collection: "Teknik SEO",
    label: "Site Denetimi",
    title: "Site Denetimi nasıl kullanılır?",
    href: "/audit",
    blurb: "Tek sayfayı ya da bütün siteyi tara; SEO hatalarını, AI botu erişimini ve iç link fırsatlarını gör, önemli sayfaları her gün izle.",
    overview: [
      "Site Denetimi sitenin teknik SEO sağlığını ve GPTBot, ClaudeBot gibi AI tarayıcılarının sayfalarına erişip erişemediğini kontrol eder.",
      "Tek bir sayfayı hızlıca denetleyebilir ya da bütün siteyi tarayıp sağlık skoru, sorun listesi, iç link fırsatları ve eksik meta, şema, alt metin önerileri alabilirsin.",
      "Önemli sayfaları Sayfa İzleme'ye eklersen her gün yeniden kontrol edilir; kritik bir değişiklikte uyarı alırsın.",
    ],
    sections: [
      {
        h: "Tek sayfayı denetle",
        steps: [
          "Sol menüden **Site Denetimi**'ne gir; **Tek sayfa** sekmesi açılır.",
          "**+ Yeni denetim**'e tıkla (ilk denetimde **Denetimi başlat**).",
          "Sayfa adresini yaz ve **Denetimi başlat →**'a bas. Aktif projenin adresi hazır gelir.",
          "**Önce bunu yap** kartından başla. **Sorunlar** tablosunda bir satıra tıklayınca sorunun ne olduğu ve nasıl düzeltileceği açılır.",
          "**AI tarayıcı erişimi** bölümünde hangi botun **İzinli**, hangisinin **Engelli** olduğuna bak.",
          "Müşteriye göndermek için **PDF rapor**'a tıkla, ajans adını yaz ve **PDF indir**'e bas.",
        ],
      },
      {
        h: "Bütün siteyi tara",
        steps: [
          "Üstteki **Bütün site** sekmesine geç.",
          "Site adresini yaz ve yanındaki listeden kaç sayfa taranacağını seç (paketindeki sınıra kadar).",
          "**Siteyi tara →**'ya tıkla. Tarama arka planda sürer; sayfadan ayrılıp sonra dönebilirsin.",
          "**Genel bakış**'ta **Sağlık skoru**, **Sorunlar** (**Hata**, **Uyarı**, **Bildirim**) ve **Öneriler — önce bunları düzelt** listesine bak.",
          "**Sorunlar** sekmesinde bir sorunu aç. Düzelttikten sonra **Düzelttim, kontrol et** ile etkilenen sayfaları yeniden taratabilir ya da **30 gün ertele**'yi seçebilirsin.",
        ],
      },
      {
        h: "İç link fırsatlarını kullan",
        bullets: [
          "**İç link fırsatları** kartı son site taramasından hazırlanır; ek tarama ya da AI gerekmez.",
          "**Yetim sayfa**: sitemap'te var ama hiçbir sayfadan link almıyor.",
          "**Zayıf bağlı sayfa**: en fazla 1 iç link alıyor.",
          "Her satırda güçlendirilecek sayfa, altında da **Buradan link ver:** ile konusu yakın sayfalar yazar. Link metni olarak hedef sayfanın konusunu anlatan bir ifade kullan.",
        ],
      },
      {
        h: "Eksik meta, şema ve alt metni üret",
        steps: [
          "**Bütün site** sayfasında **Meta, şema ve alt metin üret** kartına in.",
          "Bir sayfa adresi yazıp **Üret**'e bas ya da **Eksiği olan sayfalar** listesindeki satırda **Üret**'e tıkla.",
          "Önerilen **Meta başlık (title)** ve **Meta açıklama** metinlerini **Kopyala** ile al.",
          "**Şema (JSON-LD)** kodunu sayfanın <head> bölümüne yapıştır; [NEEDS: …] yazan alanları kendi bilginle doldur.",
          "Görsel alt metinlerini tek tek ya da **Hepsini kopyala** ile al.",
        ],
      },
      {
        h: "Önemli sayfaları her gün izle",
        steps: [
          "**Bütün site** sayfasının altındaki **Sayfa İzleme** bölümünde **+ Sayfa ekle**'ye tıkla.",
          "**Sayfa adresi** alanını doldur; istersen **Etiket** ve **Slack webhook** ekle, sonra **Ekle**'ye bas.",
          "Ya da tarama raporunun **Sayfalar** sekmesinde bir satırı açıp **Değişiklikleri izle**'ye tıkla; sayfa eklenir ve ilk kontrol hemen yapılır.",
          "Yeni eklediğin sayfalar için **Hepsini kontrol et**'e bas. İlk kontrol başlangıç kaydıdır; sonraki kontroller her gün otomatik çalışır.",
          "Bir satıra tıklayıp **Ne değişti?** ve **Puan geçmişi** bölümlerine bak; gelen uyarıyı **Gördüm** ile kapat.",
        ],
      },
    ],
    tip: "Tek bir sayfanın içeriğini ve AI alıntılanabilirliğini derinlemesine incelemek için **Sayfa Analizi**'ni kullan.",
    warn: "İç link fırsatları, meta üretici ve Sayfa İzleme aktif projenin sitesine göre çalışır; önce doğru projenin seçili olduğundan emin ol.",
    faq: [
      {
        q: "Denetim ve tarama kota harcar mı?",
        a: "Tek sayfa denetimi ve site taraması AI kullanmaz. Meta, şema ve alt metin üretici her sayfa için 1 üretim hakkı kullanır; tek sayfa denetimindeki **AI ile düzeltme yaz** da 1 AI sorgusu harcar.",
      },
      {
        q: "Sayfa İzleme ne zaman uyarı verir?",
        a: "Sayfa açılmazsa, noindex eklenirse, başlık silinirse, canonical değişirse, içerik yarıdan fazla kısalırsa ya da bir AI cevap botu yeni engellenirse uyarı oluşur. Slack webhook girdiysen uyarı oraya da gider.",
      },
      {
        q: "Tarama neden yavaş ilerliyor?",
        a: "Site robots.txt'de bekleme süresi (Crawl-delay) istiyorsa sayfalar tek tek ve daha yavaş taranır. Tarama sunucuda sürer, sayfayı açık tutman gerekmez.",
      },
    ],
  },
  {
    slug: "sayfa-analizi",
    collection: "Teknik SEO",
    label: "Sayfa Analizi",
    title: "Sayfa Analizi nasıl kullanılır?",
    href: "/article-writer",
    blurb: "Tek bir sayfanın title, meta, alt metin, iç link ve şemasını yapay zekâyla incele; AI'ın alıntılayabileceği bir sürüm al.",
    overview: [
      "Sayfa Analizi tek bir sayfayı yapay zekâyla derinlemesine okur: title, meta açıklama, canonical, görsel alt metinleri, iç linkler ve şema için mevcut hâli ve öneriyi yan yana gösterir.",
      "Sayfanın AI cevaplarında ne kadar kolay alıntılanabileceğini puanlar ve içeriği bu açıdan yeniden düzenler. Yayındaki önemli bir sayfayı iyileştirmeden önce kullan.",
    ],
    sections: [
      {
        h: "Analizi başlat",
        steps: [
          "Sol menüden **Sayfa Analizi**'ne gir.",
          "Kutuya incelemek istediğin sayfanın adresini yaz. Aktif projenin ana sayfası hazır gelir; bir blog yazısı ya da ürün sayfası için adresi değiştir.",
          "**Analizi başlat**'a tıkla. Sonuç hazırlanırken düğmede **Analiz ediliyor…** yazar.",
          "Sağ üstteki kullanım göstergesinden bu ay kalan analiz hakkını kontrol et.",
        ],
      },
      {
        h: "Sonuçları oku",
        bullets: [
          "Üst kartta sayfanın **Sayfa tipi**, **Arama niyeti** ve **Hedef anahtar kelime** bilgisi yazar.",
          "**1. Sayfa Başlığı (Title)**, **2. Meta Açıklaması** ve **3. Canonical URL**: **Mevcut** ve **Önerilen** yan yana, altında nedeni.",
          "**4. Görsel Alt Metinleri**: alt metni eksik ya da zayıf görseller için önerilen metin.",
          "**5. Internal Linkler**: **Mevcut linklerde sorun** ve **Kaçırılmış link fırsatları** (önerilen anchor ve hedef).",
          "**6. FAQ Schema** ve **7. Article Schema**: durum etiketi (**Mevcut ve doğru**, **Mevcut ama uyumsuz**, **Eksik**, **Bu sayfa için geçerli değil**) ve gerekiyorsa kopyalanabilir JSON-LD.",
          "**8. Makale Önerileri** bulunan boşluklardan çıkar; **9. Öncelik Sırası** neyi önce yapacağını söyler.",
          "**İçerik kontrolleri** her maddeyi **Var**, **Eksik** ya da **Belirsiz** olarak işaretler; çelişki ancak sayfadan alıntıyla gösterilebiliyorsa sayılır.",
        ],
      },
      {
        h: "AI alıntılanabilirliğini artır",
        steps: [
          "**10. AI Citability Score & GEO Rewrite** bölümüne in ve **AI Citability Score** puanına bak.",
          "**Yapısal eksikler** listesindeki maddeleri not al.",
          "**GEO-Optimized Rewrite** kartında **Göster**'e bas; sayfanın kendi içeriğinden, doğrudan alıntılanabilir biçimde yeniden düzenlenmiş metni oku.",
          "Metni **Kopyala** ile al. [NEEDS: …] yazan yerleri gerçek bilgiyle doldurmadan yayınlama.",
          "**Alıntı kaynağı önerileri** listesine bakarak sayfaya ekleyeceğin veri ya da kaynak türünü belirle.",
        ],
      },
    ],
    tip: "Bütün sitedeki teknik sorunları görmek için **Site Denetimi**'nde **Bütün site** taramasını kullan.",
    warn: "Her analiz paketindeki sayfa analizi hakkından 1 kullanır; hakkın bitince analiz başlamaz.",
    faq: [
      {
        q: "Analiz sonuçları kaydediliyor mu?",
        a: "Hayır. Sonuç yalnızca ekranda kalır; sayfadan çıkarsan tekrar analiz etmen gerekir. İşine yarayan önerileri kopyalayıp sakla.",
      },
      {
        q: "Önerilerde sayfada olmayan bilgi uydurulur mu?",
        a: "Hayır. Sayfada olmayan bir bilgi gerektiğinde [NEEDS: …] olarak işaretlenir. **Alıntı kaynağı önerileri** de gerçek veri değildir; ne tür bir kaynak araman gerektiğini söyler.",
      },
      {
        q: "Site Denetimi'nden farkı ne?",
        a: "Site Denetimi teknik kontrolleri AI kullanmadan yapar. Sayfa Analizi içeriği yapay zekâyla okur ve somut yeniden yazım önerileri verir; bu yüzden analiz hakkı kullanır.",
      },
    ],
  },
  {
    slug: "backlinkler",
    collection: "Teknik SEO",
    label: "Backlinkler",
    title: "Backlinkler nasıl kullanılır?",
    href: "/backlinks",
    blurb: "Sitene link veren siteleri, markanın linksiz geçtiği haberleri ve rakiplerine link verip sana vermeyen kaynakları gör.",
    overview: [
      "Backlinkler sitene link veren siteleri, markanın geçtiği haberleri ve link isteyebileceğin kaynakları tek yerde toplar.",
      "Bağlantı gerekmez: ücretsiz açık kaynaklar (Wikipedia, Hacker News, Reddit ve haberler) taranır. Search Console CSV'si ya da Bing Webmaster bağlantısıyla liste tamamlanır.",
    ],
    sections: [
      {
        h: "Link veren siteleri gör",
        steps: [
          "Sol menüden **Backlinkler**'e gir. Aktif projenin sitesi otomatik yüklenir.",
          "Üstteki kartlarda **Link veren site**, **Toplam link**, **Ortalama DR**, **Güçlü kaynak** ve **Linksiz bahsetme** sayılarına bak.",
          "**Link veren siteler** sekmesinde **Tümü**, **Canlı**, **DR 50+** ya da **Kaybedilen** ile filtrele; **Site ya da anchor ara…** kutusuyla ara.",
          "Bir satıra tıkla; DR, link sayısı, kaynak, bağlantı metinleri ve link verilen sayfaların açılır.",
          "Veriyi tazelemek için **↻ Yenile**'ye bas.",
        ],
      },
      {
        h: "Listeyi CSV ve Bing ile tamamla",
        steps: [
          "Sağ üstteki **Kaynaklar & CSV**'ye tıkla.",
          "Search Console'da Bağlantılar → Dışa aktar → “En çok bağlantı veren siteler” dosyasını indir.",
          "**Dosya seç** ile yükle (en fazla 5 MB). Bing Webmaster dışa aktarmaları da okunur.",
          "Hangi sayfanın kaç link aldığını (**En çok link alan sayfalar**) görmek için **Bağla →** ile Bing Webmaster'ı bağla.",
          "Başka bir siteyi incelemek için **Site** kutusuna adresi yazıp **Getir**'e bas.",
        ],
      },
      {
        h: "Link fırsatlarını değerlendir",
        bullets: [
          "**Bahsetmeler**: son 3 ayda markanın geçtiği haberler. **Linksiz (fırsat)** filtresinde **✦ Link iste** kısa bir rica e-postası taslağı yazar.",
          "**Kaybedilen** bir siteyi açınca **✦ Linki geri iste (e-posta taslağı)** çıkar.",
          "**Rakip fırsatları**: son GEO testinde AI cevaplarının kaynak gösterdiği dış siteler ve sende durumları; **E-posta taslağı →** ile ulaş.",
          "**Link planı**: **Link planını çıkar** rakiplerine link veren siteleri inceler; yazman gereken 5 yazıyı, anchor önerilerini ve link isteyeceğin siteleri verir. **Yazıyı yaz (sihirbaz hazır açılır)** ile editöre geçersin.",
          "**Sektör kaynakları**: sektörünü seç, **Siteleri tara**'ya bas; AI'ın sektöründe kaynak gösterdiği sitelerde sen ve rakiplerin var mısınız gör.",
        ],
      },
    ],
    tip: "Rakip fırsatları son GEO testine dayanır; test yoksa önce **GEO Görünürlük**'te bir test çalıştır.",
    warn: "**Link planı** için Proje Ayarları'nda rakip tanımlı olmalı. **Kaybedildi** durumu yalnızca linkin kaybolduğunu bildiren bağlı bir veri kaynağı varsa görünür.",
    faq: [
      {
        q: "Bildiğim bazı linkler neden listede yok?",
        a: "Ücretsiz kaynaklar yalnızca Wikipedia, Hacker News, Reddit ve haberlerdeki linkleri bulur. Google'ın bildiği linkler için Search Console CSV'sini yükle; Bing Webmaster bağlarsan onun verisi de eklenir.",
      },
      {
        q: "E-posta taslakları otomatik gönderilir mi?",
        a: "Hayır, taslak gönderilmez. **Konu + metni kopyala** ile alıp kendi e-postandan gönderirsin. Her taslak 1 AI sorgusu kullanır.",
      },
      {
        q: "Veriler ne sıklıkla güncellenir?",
        a: "Sonuçlar 24 saat saklanır; daha eskiyse sayfayı açınca yeniden toplanır. Hemen tazelemek için **↻ Yenile**'yi kullan (saatte en fazla 10 yenileme).",
      },
    ],
  },
  {
    slug: "yazilar-ve-takvim",
    collection: "İçerik ve Rapor",
    label: "Yazılar ve Takvim",
    title: "Yazılar ve Takvim nasıl kullanılır?",
    href: "/editor",
    blurb: "Anahtar kelimeden SEO ve GEO uyumlu yazı üret, editörde düzenle, takvime koy, Autoblog kur ve WordPress'e taslak gönder.",
    overview: [
      "Yazılar ve Takvim anahtar kelimeden plan çıkarıp yazı üretir, yazıyı canlı SEO ve GEO puanıyla düzenlemeni sağlar ve bağlı sitene gönderir.",
      "Takvim ve onay ekranında ayın yazılarını planlar, Autoblog ile düzenli yazı üretimini otomatiğe bağlarsın.",
    ],
    sections: [
      {
        h: "Yeni yazı oluştur",
        steps: [
          "Sol menüden **Yazılar ve Takvim**'e gir; **Liste** sekmesi açılır.",
          "**+ Yeni yazı**'ya tıkla. Hiç yazın yoksa sihirbaz doğrudan sayfada açılır.",
          "Anahtar kelimeyi yaz, **Konu öner →**'e bas ve bir başlık seç ya da **Ya da kendi başlığın** alanını doldur.",
          "**Plan çıkar →** ile içerik planını al; başlıkları düzenle, sırala, sil ya da ekle.",
          "**Uzunluk**, **Ton**, **Biçim** ve **Yazıya eklenecekler** (ör. **SSS bölümü**, **İç linkler**, **Kalite kontrolü**) seçeneklerini belirle.",
          "**Yazıyı yaz →**'a tıkla. Genelde 1–2 dakika sürer; bitince editörde açılır.",
        ],
      },
      {
        h: "Editörde düzenle",
        bullets: [
          "Sağ paneldeki **Puan** sekmesi SEO ve **GEO / AI** puanını canlı gösterir; eksik maddelerin yanındaki **düzelt** ile düzeltirsin.",
          "Bir paragrafa tıklayınca **Sadeleştir**, **Yeniden yaz**, **Uzat**, **Kısalt**, **Cevap-önce**, **Tablo yap** gibi işlemler çıkar; öneriyi **Kabul et** ya da **Reddet**.",
          "**Meta** sekmesinde SEO title ve meta açıklamayı düzenle.",
          "Yazı yarıda kesildiyse **Sonunu tamamla**'ya bas.",
          "**Kaydet** ile kaydet; metni **Markdown** ya da **HTML** olarak kopyala. Sitendeki bir yazıyı iyileştirmek için listede **Sitedeki yazıyı aç**'ı kullan.",
        ],
      },
      {
        h: "WordPress'e taslak gönder",
        steps: [
          "Editörün üst çubuğunda **Yayınla**'ya tıkla; yazı önce kaydedilir.",
          "**Site** listesinden bağlı siteni seç.",
          "**Nasıl gönderilsin?** altında **Sitede taslak**'ı seç (ya da **Hemen yayınla** veya **Zamanla**).",
          "**URL kısa adı** alanını kontrol et; **İçindekiler listesi** ve **Şema** seçeneklerini aç ya da kapat.",
          "**Taslak olarak gönder**'e tıkla, sonra **Sitede düzenle ↗** ile yazıyı WordPress'te aç.",
        ],
      },
      {
        h: "Takvim ve Autoblog",
        bullets: [
          "**Takvim ve onay** sekmesi ayın yayınlanan, planlanan ve Autoblog'dan gelecek yazılarını gösterir. Bir güne tıklayıp **Bu güne yazı planla** ile hazır bir yazıyı o güne koyarsın; bu yalnızca Epicsem takvimindeki plandır.",
          "**Onay kuyruğu**'nda Autoblog taslaklarını **Onayla**, **Düzenle** ya da **Reddet**.",
          "**Autoblog** sekmesinde **+ Yeni autoblog** ile konu kaynağını (**Kayıtlı besleme**, **Anahtar kelimeler**, **RSS beslemesi**), **Takvim**'i ve **Yazı hazır olunca ne olsun?** seçeneğini belirle; **Autoblog'u başlat** deyince ilk çalışma hemen yapılır.",
          "**Beslemeler** sekmesinde kendini yenileyen anahtar kelime, haber, RSS ya da YouTube beslemesi kurarsın.",
        ],
      },
    ],
    tip: "Hangi konuyu yazacağını bulmak için önce **Anahtar Kelime Planlayıcı**'ya bak.",
    warn: "Yazı göndermek için önce site bağlamalısın: **Bağlantılar** → **Yayın hedefleri** → **Site bağla** (WordPress kullanıcı adı ve uygulama parolası). Doldurulmamış [NEEDS: …] alanı olan yazı canlıya çıkmaz, taslak olarak gider.",
    faq: [
      {
        q: "Yazı üretmek kaç hak kullanır?",
        a: "Konu önerisi ve plan ücretsizdir; yazının kendisi 1 içerik üretim hakkı kullanır (paketindeki sınıra kadar). **Kaynaklı bilgiler** seçeneği ve gerekirse **Kalite kontrolü** birer AI sorgusu daha harcar.",
      },
      {
        q: "Autoblog yazıları kendiliğinden yayınlanır mı?",
        a: "Yalnızca **Tam otomasyon** seçersen. **Onaylı otomasyon**'da yazılar **Onay kuyruğu**'nda bekler, **Sitede taslak**'ta sitene taslak olarak gider. **Kalite kapısı** ile puanı düşük yazıları kuyrukta bekletebilirsin.",
      },
      {
        q: "Müşterim yazıyı onaylayabilir mi?",
        a: "Evet. Editörde **Müşteriye onaya gönder** okunur bir link kopyalar; müşteri onaylar ya da not yazar. Sonuç editörde **Müşteri onayı** satırında görünür.",
      },
    ],
  },
  {
    slug: "raporlar",
    collection: "İçerik ve Rapor",
    label: "Raporlar",
    title: "Raporlar nasıl kullanılır?",
    href: "/geo/aylik",
    blurb: "Müşterine aylık AI görünürlük raporu hazırla: blokları düzenle, PDF olarak kaydet, girişsiz paylaşım linki gönder.",
    overview: [
      "Aylık rapor, seçtiğin dönemdeki GEO testlerinden, yapılan işlerden ve sıradaki işlerden müşteriye gidecek bir rapor hazırlar.",
      "Raporu PDF olarak kaydedebilir, girişsiz bir linkle paylaşabilir ve bloklarını kendi düzenine göre değiştirebilirsin. Son testin ayrıntısı **Son test raporu**'nda.",
    ],
    sections: [
      {
        h: "Aylık raporu hazırla",
        steps: [
          "Sol menüden **Raporlar**'a gir.",
          "**Dönem** listesinden **Son 30 gün**, **Son 60 gün** ya da **Son 90 gün**'ü seç.",
          "**Hazırlayan** alanına ajans adını yaz; PDF'te ve paylaşımda görünür.",
          "**Puan**, **Sonuçlar**, **Bu dönemde ne yapıldı** ve **Sırada ne var** bölümlerini kontrol et.",
          "Rapora yeni bölüm geldiyse **Rapora ekle** ya da **Gerek yok**'a bas.",
        ],
      },
      {
        h: "Blokları düzenle",
        steps: [
          "**Raporu düzenle**'ye tıkla.",
          "**Şablon uygula…** listesinden **Tam aylık rapor** ya da **Kısa özet**'i seç.",
          "**Blok ekle…** ile eksik bölümü ekle; blokları ↑ ↓ ile taşı, **Kaldır** ile çıkar.",
          "**Not ekle** ile kendi notunu yaz; **Öneriden doldur** açık işleri nota ekler.",
          "**Düzeni kaydet**'e bas. Aynı düzeni sonra kullanmak için **Şablon olarak kaydet** (bu tarayıcıda saklanır).",
        ],
      },
      {
        h: "PDF al ve linkle paylaş",
        steps: [
          "**PDF olarak kaydet** tarayıcının yazdırma penceresini açar; hedef olarak PDF'i seç.",
          "**Paylaş**'a tıkla; istersen şifre, **Epicsem adını gizle (beyaz etiket)**, logo ve **Marka rengi** ekle.",
          "**Bu anki hâliyle sabitle** işaretliyse link bu sürümü gösterir; işaretli değilse her açılışta günceldir.",
          "Geçerlilik süresini seç ve **Link oluştur ve kopyala**'ya bas.",
          "Listede linkin kaç kez açıldığını gör; sabit linki **Güncelle** ile yenile, **İptal et** ile kapat.",
        ],
      },
      {
        h: "Son test raporu ve rakip karşılaştırması",
        bullets: [
          "**Son test raporu** son GEO testinin soru ve cevaplarından hazırlanır: **Özet: ne yapmalı?**, kaybettiğin ve kazandığın sorular, **AI seni nasıl anlatıyor?** gibi bölümler içerir. Düzenleme, paylaşım ve PDF aynı şekilde çalışır.",
          "Rakibin neden önde olduğunu anlatan bölümde rakip sayfasının yanındaki **Karşılaştır**, **Rakip sayfası ile karşılaştır** ekranını açar.",
          "Bu ekran rakipte olup senin sayfanda karşılığı olmayan başlıkları listeler; **Eksik bölümlerle taslak yaz** editörü hazır açar.",
          "**Markdown indir** raporu başka bir araca yapıştırmak için metin dosyası olarak verir.",
        ],
      },
    ],
    tip: "Rapordaki **Bu dönemde ne yapıldı** bölümü yayımlanan yazıları da sayar; yazıları **Yazılar ve Takvim**'den yayınla.",
    warn: "Rapor GEO testlerinden hazırlanır; dönemde test yoksa önce **GEO Görünürlük**'te test çalıştır. AI ziyaret bölümü GA4 bağlantısı, Google sıraları bölümü Sıra Takibi verisi ister.",
    faq: [
      {
        q: "Müşterim linki açmak için giriş yapmalı mı?",
        a: "Hayır. Link salt okunurdur ve girişsiz açılır; şifre koyduysan önce şifre sorulur. Süresi dolunca ya da **İptal et** deyince çalışmaz.",
      },
      {
        q: "Eksik bağlantı notları müşteriye görünür mü?",
        a: "Hayır. Örneğin GA4 bağlı değilse **AI asistanlarından gelen ziyaret** bölümündeki not yalnızca sana görünür; müşteri linkinde bölüm gizlenir.",
      },
      {
        q: "Rapordaki veriler nereden geliyor?",
        a: "Seçtiğin dönemdeki GEO testlerinden (ChatGPT, Gemini ve Google AI Overviews), iş listesinde yapıldı işaretlenen işlerden ve yayımlanan yazılardan.",
      },
    ],
  },
];

/** Vitrindeki ürün bağlantıları uygulama yerine kılavuza gider: uygulama adresi → /yardim/slug. */
export const GUIDE_LINKS: Record<string, string> = Object.fromEntries(HELP_GUIDES.map((g) => [g.href, `/yardim/${g.slug}`]));
export const guideHref = (href: string) => GUIDE_LINKS[href] ?? href;

const EXTRA_ICONS: Record<string, string> = { "/onboarding": "overview", "/yapilacaklar": "check", "/harita-sira": "local" };
/** Kartta menüdeki ikonun aynısı. */
export const helpIcon = (g: HelpGuide) => EXTRA_ICONS[g.href] ?? NAV_GROUPS.flatMap((x) => x.items).find((i) => i.href === g.href)?.icon ?? "knowledge";
