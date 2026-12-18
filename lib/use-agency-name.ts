"use client";

import { useEffect, useState } from "react";

/**
 * Ajans adı (beyaz etiketli rapor, teklif PDF'i, satış linkleri). Hesaba kaydedilir (/api/auth/me),
 * böylece her cihazda aynıdır; tarayıcıda da tutulur ki sayfa açılır açılmaz görünsün. Ortak
 * misafir hesabında sunucu saklamaz, yalnız tarayıcıdaki değer kalır.
 */
const STORAGE_KEY = "epicsem-agency-name";
let saveTimer: ReturnType<typeof setTimeout> | undefined;

export function useAgencyName(): [string, (value: string) => void] {
  const [name, setLocal] = useStoredString(STORAGE_KEY);
  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.agencyName) return setLocal(d.agencyName);
        // Eskiden yalnız tarayıcıda tutuluyordu: hesapta yoksa bir kez hesaba taşı.
        const local = d?.user ? window.localStorage.getItem(STORAGE_KEY) : null;
        if (local) fetch("/api/auth/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ agencyName: local }) }).catch(() => {});
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps -- yalnız ilk açılışta
  }, []);
  function set(value: string) {
    setLocal(value);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      fetch("/api/auth/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ agencyName: value }) }).catch(() => {});
    }, 600); // her tuşta değil, yazma bitince kaydet
  }
  return [name, set];
}

/** Ajans logosu ve marka rengi: hesapta saklanır (her cihazda aynı), tarayıcıda da tutulur ki hemen görünsün.
 * Geçersiz değer (ör. okunmayan renk) hesaba yazılmaz; sunucu reddeder, tarayıcıdaki kalır. */
let brandTimer: ReturnType<typeof setTimeout> | undefined;
export function useAgencyBrand(): { logo: string; setLogo: (v: string) => void; color: string; setColor: (v: string) => void } {
  const [logo, setLogoLocal] = useStoredString("epicsem-agency-logo");
  const [color, setColorLocal] = useStoredString("epicsem-agency-color");
  useEffect(() => {
    fetch("/api/auth/brand")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        if (d.logo) setLogoLocal(d.logo);
        if (d.color) setColorLocal(d.color);
        // Eskiden yalnız tarayıcıda tutuluyordu: hesapta yoksa bir kez hesaba taşı.
        try {
          const up = { ...(!d.logo && localStorage.getItem("epicsem-agency-logo") ? { logo: localStorage.getItem("epicsem-agency-logo") } : {}), ...(!d.color && localStorage.getItem("epicsem-agency-color") ? { color: localStorage.getItem("epicsem-agency-color") } : {}) };
          if (Object.keys(up).length) save(up);
        } catch {
          // localStorage yoksa taşınacak bir şey de yok
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps -- yalnız ilk açılışta
  }, []);
  const save = (b: object) => fetch("/api/auth/brand", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).catch(() => {});
  return {
    logo,
    setLogo: (v) => {
      setLogoLocal(v);
      save({ logo: v });
    },
    color,
    setColor: (v) => {
      setColorLocal(v);
      clearTimeout(brandTimer);
      brandTimer = setTimeout(() => save({ color: v }), 600); // renk seçici her harekette değişir
    },
  };
}

/** Aynı tarayıcı-başına saklama, başka marka alanları için (logo, renk). */
export function useStoredString(key: string, initial = ""): [string, (value: string) => void] {
  const [agencyName, setAgencyNameState] = useState(initial);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(key);
      if (stored) setAgencyNameState(stored);
    } catch {
      // localStorage can throw in some private-browsing contexts — safe to ignore,
      // the field just won't be remembered for that visitor.
    }
  }, []);

  function setAgencyName(value: string) {
    setAgencyNameState(value);
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // best-effort — see above
    }
  }

  return [agencyName, setAgencyName];
}
