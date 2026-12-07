import Link from "next/link";
import { BTN1, BTN2 } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center gap-3 px-4 text-center">
      <div className="text-sm font-medium text-sub">404</div>
      <h1 className="text-xl font-semibold text-ink">Bu sayfa yok</h1>
      <p className="text-sm text-sub">Adres yanlış yazılmış ya da sayfa kaldırılmış olabilir.</p>
      <div className="mt-2 flex gap-2">
        <Link href="/dashboard" className={BTN1}>Panele git</Link>
        <Link href="/" className={BTN2}>Ana sayfa</Link>
      </div>
    </div>
  );
}
