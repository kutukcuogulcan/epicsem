import { redirect } from "next/navigation";

// Sayfa İzleme artık Site Taraması sayfasının içinde; eski bağlantılar oraya gider.
export default function MonitorMoved() {
  redirect("/import#sayfa-izleme");
}
