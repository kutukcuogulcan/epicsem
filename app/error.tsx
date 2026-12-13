"use client";

import Link from "next/link";
import { BTN1, BTN2 } from "@/components/ui";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center gap-3 px-4 text-center">
      <div className="text-sm font-medium text-sub">Hata</div>
      <h1 className="text-xl font-semibold text-ink">Bir şeyler ters gitti</h1>
      <p className="text-sm text-sub">Sayfa yüklenirken beklenmeyen bir hata oldu. Tekrar dene; sürerse bize yaz.</p>
      <div className="mt-2 flex gap-2">
        <button type="button" onClick={reset} className={BTN1}>Tekrar dene</button>
        <Link href="/dashboard" className={BTN2}>Panele git</Link>
      </div>
    </div>
  );
}
