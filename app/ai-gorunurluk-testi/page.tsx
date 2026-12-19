import type { Metadata } from "next";
import FreeCheck from "./FreeCheck";
import ToolGuide, { type GuideSection } from "@/components/ToolGuide";

const GUIDE: GuideSection[] = [
  { h: "AI görünürlüğü nedir?", p: ["Müşteriler artık bir ürün ya da hizmeti yalnız Google'da değil, ChatGPT, Gemini, Claude ve Perplexity'ye sorarak da araştırıyor. AI görünürlüğü, markanın bu cevaplarda anılması, önerilmesi ve kaynak olarak gösterilmesidir. Buna yönelik çalışmaya GEO (Generative Engine Optimization) da denir."] },
  { h: "AI motorları siteleri nasıl seçer?", p: ["AI motorları cevap verirken çoğu zaman web'de arama yapar, bulduğu sayfaları okur ve cevabı bunlardan derler. Bir sitenin kaynak olabilmesi için önce okunabilmesi gerekir: botlar robots.txt ya da güvenlik duvarıyla engellenmemeli, içerik JavaScript'e gömülü kalmadan HTML'de görünmelidir.", "Okunabilen sayfalar arasında, soruyu doğrudan ve açık cevaplayan, kim tarafından yazıldığı ve ne zaman güncellendiği belli olan içerikler öne çıkar."] },
  { h: "Bu test hangi hazırlıkları ölçer?", p: ["AI botlarına erişim, yapısal veri (JSON-LD), doğrudan cevap veren içerik, meta bilgiler, site haritası ve güven sinyalleri gibi teknik ve içerik şartlarını kontrol eder.", "llms.txt dosyasına da bakar. llms.txt, sitenin AI'ya özetini sunmak için önerilmiş bir dosyadır; henüz resmi bir standart değildir ve büyük motorların ne kadar kullandığı net değildir. Eklemesi kolay olduğu için önerilir ama tek başına sonucu değiştirmez."] },
  { h: "Hazır olmak, görünür olmak demek değildir", p: ["Bu test sitenin AI tarafından okunmaya ve kaynak gösterilmeye hazır olup olmadığını ölçer. Markanın gerçek cevaplarda kaç kez anıldığını, rakiplerin önüne geçip geçmediğini ve hangi sitelerin kaynak gösterildiğini görmek için soruları AI motorlarına düzenli olarak sorup cevapları ölçmek gerekir. Epicsem bunu ücretsiz deneme hesabıyla her hafta yapar."] },
];

export const metadata: Metadata = {
  title: "Ücretsiz AI Görünürlük Testi — Siten ChatGPT ve Gemini'ye hazır mı? | Epicsem",
  description: "Sitenin ChatGPT, Gemini, Perplexity ve Google AI Overviews'da kaynak gösterilmeye hazır olup olmadığını 30 saniyede ücretsiz test et: AI botları, llms.txt, yapısal veri, cevap-önce içerik.",
  alternates: { canonical: "/ai-gorunurluk-testi" },
};

export default function Page() {
  return (
    <>
      <FreeCheck />
      <ToolGuide title="AI görünürlüğü (GEO) rehberi" sections={GUIDE} current="/ai-gorunurluk-testi" />
    </>
  );
}
