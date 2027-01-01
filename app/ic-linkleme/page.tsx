import { redirect } from "next/navigation";

// İç Linkleme artık Site Taraması raporunun içinde; eski bağlantılar oraya gider.
export default function InternalLinksMoved() {
  redirect("/import#ic-linkleme");
}
