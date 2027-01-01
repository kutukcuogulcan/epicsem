import { redirect } from "next/navigation";

// İndeksleme aracı kaldırıldı; IndexNow bildirimi Site Taraması raporunda ("Arama motorlarına bildir") ve yayında otomatik.
export default function IndexingMoved() {
  redirect("/import");
}
