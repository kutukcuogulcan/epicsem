import type { Metadata } from "next";
import MetaChecker from "./MetaChecker";
import ToolGuide, { type GuideSection } from "@/components/ToolGuide";

const GUIDE: GuideSection[] = [
  { h: "Title etiketi", p: ["Title, arama sonucunda tıklanan mavi başlıktır ve sayfanın ne hakkında olduğunu hem kullanıcıya hem arama motoruna söyler. Her sayfada farklı olmalı ve ana konuyu başta söylemelidir.", "Google başlıkları piksel genişliğine göre keser; 30–60 karakter çoğu zaman tamamen görünür. Marka adını sona koymak, asıl konuya yer bırakır."] },
  { h: "Meta açıklama", p: ["Meta açıklama, başlığın altındaki kısa metindir. Doğrudan bir sıralama sinyali değildir ama tıklanma oranını etkiler: sayfada ne bulunacağını ve neden tıklanması gerektiğini anlatmalıdır.", "Google bazen açıklamayı sayfadaki başka bir metinle değiştirir. Yine de 70–160 karakterlik, sayfaya özgü bir açıklama yazmak, bunun olma ihtimalini azaltır."] },
  { h: "Canonical ve noindex", p: ["Canonical etiketi, aynı içeriğin birden fazla adresi varsa (parametreli adresler, www ve www'suz sürümler gibi) asıl adresin hangisi olduğunu söyler. Google bunu bir ipucu olarak değerlendirir, kesin komut olarak değil.", "Meta robots içindeki noindex ise sayfanın arama sonuçlarına girmemesini ister. Yayındaki önemli bir sayfada yanlışlıkla bırakılmış noindex, sayfanın tamamen görünmez olmasına yol açar; bu yüzden araç bunu ilk sırada kontrol eder."] },
  { h: "H1, Open Graph ve yapısal veri", p: ["Sayfada konuyu söyleyen tek bir H1 başlığı olması, hem okuyucu hem botlar için yapıyı netleştirir.", "Open Graph (og:title, og:description, og:image) ve X kartı etiketleri, sayfa WhatsApp, LinkedIn ya da X'te paylaşıldığında görünen önizlemeyi belirler.", "JSON-LD yapısal veri, sayfadaki işletme, ürün, makale ya da SSS bilgisini makinelerin okuyabileceği biçimde verir. Arama motorları ve AI motorları içeriği bununla daha doğru anlar."] },
  { h: "Tek sayfa değil, tüm site", p: ["Bu araç yazdığın tek sayfaya bakar. Sitendeki tüm sayfalarda eksik başlık, tekrarlanan açıklama ve kırık etiketleri bulmak için ücretsiz hesapla site denetimini çalıştırabilirsin."] },
];

export const metadata: Metadata = {
  title: "Ücretsiz Meta Etiket Kontrolü — Title, açıklama, canonical, OG | Epicsem",
  description: "Bir sayfanın title, meta açıklama, canonical, robots, H1, Open Graph ve yapısal veri etiketlerini kayıt olmadan ücretsiz kontrol et; Google önizlemesini ve düzeltmeleri gör.",
  alternates: { canonical: "/ucretsiz-meta-kontrol" },
};

export default function Page() {
  return (
    <>
      <MetaChecker />
      <ToolGuide title="Meta etiketleri rehberi" sections={GUIDE} current="/ucretsiz-meta-kontrol" />
    </>
  );
}
