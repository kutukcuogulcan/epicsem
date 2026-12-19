import type { Metadata } from "next";
import RobotsChecker from "./RobotsChecker";
import ToolGuide, { type GuideSection } from "@/components/ToolGuide";

const GUIDE: GuideSection[] = [
  { h: "robots.txt nedir?", p: ["robots.txt, sitenin kök dizininde duran (siteniz.com/robots.txt) düz bir metin dosyasıdır. Botlara sitenin hangi bölümlerini tarayabileceklerini söyler. Her kural grubu bir User-agent satırıyla başlar, altındaki Allow ve Disallow satırları o botun neyi okuyup okuyamayacağını belirler.", "Dosya bir istektir, kilit değildir: kurallara uyan botlar onu okur ve uyar. Sayfayı gerçekten gizlemek için şifre ya da sunucu tarafı erişim kontrolü gerekir."] },
  { h: "AI botları neden önemli?", p: ["ChatGPT, Claude, Perplexity ve Gemini gibi motorlar bir soruya cevap verirken web sayfalarını okur ve kaynak gösterir. Botları robots.txt ile engellenen bir site, bu cevaplarda kaynak olarak çıkma şansını büyük ölçüde kaybeder.", "Çoğu engel bilinçli değildir: güvenlik eklentileri, hazır temalar ya da yıllar önce eklenmiş genel bir 'User-agent: *' ve 'Disallow: /' kuralı yeni AI botlarını da kapsar."] },
  { h: "Kaynak, canlı okuma ve eğitim botları arasındaki fark", p: ["Kaynak (arama) botları, AI motorunun arama dizinini oluşturur; cevaplarda bağlantı verilen sayfalar buradan gelir. Örnek: OAI-SearchBot, Claude-SearchBot, PerplexityBot.", "Canlı okuma botları, bir kullanıcı sohbet içinde bir sayfayı istediğinde o anda siteye gelir. Örnek: ChatGPT-User, Claude-User, Perplexity-User.", "Eğitim botları, içeriği modelin eğitiminde kullanmak için toplar. Örnek: GPTBot, ClaudeBot, Google-Extended. Bunları engellemek kaynak gösterilmeni doğrudan engellemez; içeriğinin eğitimde kullanılmasını istemiyorsan engellemek meşru bir tercihtir."] },
  { h: "Engeli nasıl kaldırırım?", p: ["Araç engelli bir cevap botu bulursa, o bot için 'User-agent: BotAdı' ve 'Allow: /' satırlarını verir. Bunları robots.txt dosyanın sonuna ekle. Bot adıyla yazılmış bir grup, genel 'User-agent: *' grubunun önüne geçer; böylece diğer kurallarını bozmadan yalnız o botu açarsın.", "WordPress kullanıyorsan robots.txt çoğu zaman bir SEO eklentisinin ayarlarından düzenlenir. Cloudflare gibi bir hizmet kullanıyorsan bot engelleme ayarlarına da bak: robots.txt izin verse bile güvenlik duvarı botu kapıda durdurabilir."] },
  { h: "Değişiklikten sonra ne yapmalıyım?", p: ["Dosyayı kaydettikten sonra bu aracı yeniden çalıştırıp sonucu kontrol et. AI motorlarının siteyi yeniden taraması zaman alır; değişikliğin cevaplara yansıması günler ya da haftalar sürebilir. Markanın AI cevaplarında gerçekten anılıp anılmadığını ücretsiz hesapla haftalık olarak ölçebilirsin."] },
];

export const metadata: Metadata = {
  title: "Ücretsiz robots.txt ve AI Botu Kontrolü — ChatGPT, Claude, Perplexity sitene girebiliyor mu? | Epicsem",
  description: "robots.txt dosyanın ChatGPT, Claude, Perplexity, Gemini ve Google botlarını engelleyip engellemediğini kayıt olmadan ücretsiz kontrol et; düzeltme satırlarını kopyala.",
  alternates: { canonical: "/ucretsiz-robots-kontrol" },
};

export default function Page() {
  return (
    <>
      <RobotsChecker />
      <ToolGuide title="robots.txt ve AI botları rehberi" sections={GUIDE} current="/ucretsiz-robots-kontrol" />
    </>
  );
}
