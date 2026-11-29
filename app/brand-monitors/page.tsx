import { redirect } from "next/navigation";

/** Marka Monitörleri GEO Görünürlük ile birleşti (aynı testler); otomatik izleme ayarı GEO sayfasında. */
export default function Removed() {
  redirect("/geo");
}
