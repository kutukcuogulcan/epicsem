"use client";

import { useEffect } from "react";

/** Ücretsiz araç sayfasının görüntülenmesini bir kez (sekme başına) sayar; JS çalıştırmayan botlar sayılmaz. */
export default function ViewPing({ tool }: { tool: string }) {
  useEffect(() => {
    const k = `viewed:${tool}`;
    try {
      if (sessionStorage.getItem(k)) return;
      sessionStorage.setItem(k, "1");
    } catch {}
    fetch("/api/free-view", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tool }), keepalive: true }).catch(() => {});
  }, [tool]);
  return null;
}
