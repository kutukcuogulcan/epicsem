"use client";

import { BTN1 } from "@/components/ui";

/** Paylaşılan raporda "PDF olarak kaydet" (tarayıcının yazdırma penceresi; baskıda kendisi gizlenir). */
export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={`${BTN1} share-tools`}>
      PDF olarak kaydet
    </button>
  );
}
