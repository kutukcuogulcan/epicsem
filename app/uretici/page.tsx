import { redirect } from "next/navigation";

// Üretici artık Site Denetimi > Bütün site içinde; eski bağlantılar oraya gider.
export default function GeneratorMoved() {
  redirect("/import#meta-sema-alt");
}
