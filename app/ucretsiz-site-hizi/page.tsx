import type { Metadata } from "next";
import SpeedChecker from "./SpeedChecker";
import ToolGuide, { type GuideSection } from "@/components/ToolGuide";

export const metadata: Metadata = {
  title: "Ücretsiz Site Hızı Testi — Core Web Vitals ve hız puanı | Epicsem",
  description: "Sitenin mobil ve masaüstü hızını, Google Core Web Vitals (LCP, INP, CLS) değerlerini ve sayfayı yavaşlatan nedenleri kayıt olmadan ücretsiz ölç.",
  alternates: { canonical: "/ucretsiz-site-hizi" },
};

const GUIDE: GuideSection[] = [
  { h: "Core Web Vitals nedir?", p: ["Core Web Vitals, Google'ın bir sayfanın kullanıcıya nasıl hissettirdiğini ölçtüğü üç değerdir: ana içeriğin ne kadar sürede göründüğü (LCP), tıklamalara ne kadar hızlı tepki verildiği (INP) ve sayfa yüklenirken içeriğin ne kadar kaydığı (CLS).", "Google bu değerleri sayfa deneyimi sinyallerinin parçası olarak kullanır. Hız tek başına sıralamayı belirlemez ama içerikleri benzer sayfalar arasında fark yaratabilir; daha önemlisi, yavaş açılan sayfayı ziyaretçi beklemeden kapatır."] },
  { h: "Gerçek kullanıcı verisi ve test puanı farkı", p: ["Gerçek kullanıcı verisi, Chrome kullanıcılarının son 28 günde sayfayı açarken yaşadığı deneyimdir; Google'ın değerlendirmede baktığı veri budur. Ziyaretçilerin %75'inin yaşadığı değer esas alınır.", "Hız puanı ise Google'ın sayfayı o an bir test cihazında yüklemesiyle hesaplanır. Sorunları bulmak için kullanışlıdır ama ölçümden ölçüme birkaç puan oynayabilir."] },
  { h: "Mobil mi masaüstü mü?", p: ["Google siteleri ağırlıklı olarak mobil sürümüne göre değerlendirir ve Türkiye'de aramaların büyük kısmı telefondan yapılır. Önce mobil sonucu düzelt; mobil ölçüm daha yavaş bir cihaz ve ağ varsayar, bu yüzden puan masaüstünden düşük çıkması normaldir."] },
  { h: "Siteyi nasıl hızlandırırım?", p: ["En sık görülen nedenler büyük ve sıkıştırılmamış görseller, sayfanın açılışını bekleten JavaScript ve CSS dosyaları, yavaş sunucu yanıtı ve sonradan yüklenip içeriği kaydıran reklam ya da görsellerdir.", "Görselleri WebP/AVIF biçiminde ve gerçek boyutunda sun, ekranın altında kalan görselleri tembel yükle (lazy load), kullanılmayan eklenti ve betikleri kaldır, görsellere genişlik ve yükseklik ver. WordPress'te bir önbellek eklentisi ve iyi bir barındırma çoğu zaman en hızlı kazancı sağlar.", "Araçtaki 'Sayfayı en çok yavaşlatanlar' listesi, Google'ın bu sayfa için tahmin ettiği en büyük kazanımları sıralar; oradan başla."] },
];

export default function Page() {
  return (
    <>
      <SpeedChecker />
      <ToolGuide title="Site hızı rehberi" sections={GUIDE} current="/ucretsiz-site-hizi" />
    </>
  );
}
