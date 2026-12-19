import type { Metadata } from "next";
import RankFinder from "./RankFinder";
import ToolGuide, { type GuideSection } from "@/components/ToolGuide";

const GUIDE: GuideSection[] = [
  { h: "Google'daki sıram neden herkese farklı görünüyor?", p: ["Google sonuçları konuma, cihaza, dile ve kişinin arama geçmişine göre değişebilir. Kendi tarayıcında arama yapınca sık ziyaret ettiğin siteler daha yukarıda görünebilir. Bu yüzden sırayı ölçerken kişiselleştirme olmadan, sabit bir konum ve cihazla bakmak gerekir; araç Google Türkiye, masaüstü ve Türkçe sonuçlarla ölçer."] },
  { h: "Hangi kelimeleri kontrol etmeliyim?", p: ["Müşterinin seni ararken yazacağı kelimelerle başla: ürün ya da hizmet adı, şehirle birlikte yazılan aramalar (ör. 'kadıköy diş kliniği') ve satın almaya yakın sorular. Yalnız marka adını ölçmek yanıltıcıdır; marka aramasında çoğu site zaten ilk sıradadır."] },
  { h: "AI özeti çıkan aramalar", p: ["Bazı aramalarda Google sonuçların üstünde yapay zekâ ile yazılmış bir özet gösterir. Bu aramalarda ilk sırada olmak bile tıklamayı garanti etmez; özetin hangi sitelere kaynak verdiği önemlidir. Araç, aradığın kelimede böyle bir özet çıkıp çıkmadığını da gösterir."] },
  { h: "Sıramı nasıl yükseltirim?", p: ["Önce üstündeki rakip sayfalara bak: aramayı yapan kişinin sorusunu hangi başlıklar ve hangi içerikle cevaplıyorlar? Sayfan aynı soruyu daha net ve daha güncel cevaplamalı, başlığı ve açıklaması aramayla örtüşmeli, teknik olarak sorunsuz açılmalıdır.", "Sıra tek bir ölçümle değil, zaman içindeki değişimle anlaşılır. Kelimelerini ücretsiz hesapla her gün takip edersen düşüşleri ve nedenlerini erken görürsün."] },
];

export const metadata: Metadata = {
  title: "Ücretsiz Google Sıra Bulucu — Siten kaçıncı sırada? | Epicsem",
  description: "Sitenin bir anahtar kelimede Google Türkiye'de kaçıncı sırada olduğunu kayıt olmadan, ücretsiz öğren. İlk 10 rakip ve AI özeti çıkıp çıkmadığı da görünür.",
  alternates: { canonical: "/ucretsiz-sira-bulucu" },
};

export default function Page() {
  return (
    <>
      <RankFinder />
      <ToolGuide title="Google sırası rehberi" sections={GUIDE} current="/ucretsiz-sira-bulucu" />
    </>
  );
}
