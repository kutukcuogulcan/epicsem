"use client";

import { BTN1, BTN2 } from "@/components/ui";
import { contactLinks } from "@/lib/contact-links";

/** Paylaşılan raporda ajans iletişimini tek dokunuşla aramaya/yazmaya çevirir (baskıda gizli; metin zaten raporda). */
export function ContactButtons({ contact, token }: { contact: string | null; token?: string }) {
  const links = contact ? contactLinks(contact) : [];
  if (!links.length) return null;
  return (
    <div className="share-tools mt-3 flex flex-wrap gap-2">
      {links.map((l, i) => (
        <a key={l.href + l.label} href={l.href} onClick={() => token && navigator.sendBeacon?.("/api/share/contact", new Blob([JSON.stringify({ token })], { type: "application/json" }))} {...(l.href.startsWith("https") ? { target: "_blank", rel: "noreferrer" } : {})} className={i === 0 ? BTN1 : BTN2}>
          {l.label}
        </a>
      ))}
    </div>
  );
}
