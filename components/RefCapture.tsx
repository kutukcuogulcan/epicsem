"use client";

import { useEffect } from "react";
import { REF_COOKIE } from "@/lib/auth-cookie-name";

/** ?ref=… ile gelen ziyaretçinin ilk kaynağını 30 gün saklar; kayıtta hesaba yazılır (lib/auth.ts signup). İlk dokunuş kazanır. */
export default function RefCapture() {
  useEffect(() => {
    const ref = new URLSearchParams(location.search).get("ref");
    if (!ref || !/^[a-z0-9-]{1,40}$/.test(ref) || document.cookie.split("; ").some((c) => c.startsWith(`${REF_COOKIE}=`))) return;
    document.cookie = `${REF_COOKIE}=${ref}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
  }, []);
  return null;
}
