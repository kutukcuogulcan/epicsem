import { redirect } from "next/navigation";

/** Bilgi bankası Proje Ayarları'nda (aynı alan); eski linkler oraya gider. */
export default function Removed() {
  redirect("/project#bilgi");
}
