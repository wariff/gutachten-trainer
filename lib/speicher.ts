"use client";

import { useEffect, useState } from "react";
import type { Korrektur } from "./korrektur";

export type Profil = Record<string, number>;
export type Verlauf = Record<string, { punkte: number; datum: string }[]>;

export const KEYS = {
  profil: "gutachten-trainer:fehlerprofil",
  verlauf: "gutachten-trainer:verlauf",
  letzter: "gutachten-trainer:letzter-fall",
  menu: "gutachten-trainer:menu-eingeklappt",
  gruppen: "gutachten-trainer:menu-gruppen",
  entwurf: (fallId: string) => `gutachten-trainer:entwurf:${fallId}`,
};

export function lese<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
/** Signal an den Konto-Abgleich: etwas wurde gespeichert (Upload kurz danach). */
export const GESCHRIEBEN = "gutachten-trainer:geschrieben";

export function schreibe(key: string, wert: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(wert));
    window.dispatchEvent(new Event(GESCHRIEBEN));
  } catch {
    /* Speicher nicht verfügbar */
  }
}

const EVENT = "gutachten-trainer:lernstand";
const melde = () => window.dispatchEvent(new Event(EVENT));

export function hatEntwurf(fallId: string) {
  return lese<string>(KEYS.entwurf(fallId), "").trim().length > 0;
}

/** Gemeinsamer Lernstand (Profil, Verlauf, letzter Fall) – synchron über alle Komponenten und Tabs. */
export function useLernstand() {
  const [profil, setProfil] = useState<Profil>({});
  const [verlauf, setVerlauf] = useState<Verlauf>({});
  const [letzter, setLetzter] = useState<string | null>(null);
  const [geladen, setGeladen] = useState(false);

  useEffect(() => {
    const lade = () => {
      setProfil(lese(KEYS.profil, {}));
      setVerlauf(lese(KEYS.verlauf, {}));
      setLetzter(lese<string | null>(KEYS.letzter, null));
      setGeladen(true);
    };
    lade();
    window.addEventListener(EVENT, lade);
    window.addEventListener("storage", lade);
    return () => {
      window.removeEventListener(EVENT, lade);
      window.removeEventListener("storage", lade);
    };
  }, []);

  function speichereKorrektur(fallId: string, k: Korrektur) {
    const p = lese<Profil>(KEYS.profil, {});
    for (const r of k.randbemerkungen) if (r.kategorie !== "lob") p[r.kategorie] = (p[r.kategorie] || 0) + 1;
    p.__versuche = (p.__versuche || 0) + 1;
    const v = lese<Verlauf>(KEYS.verlauf, {});
    v[fallId] = [...(v[fallId] || []), { punkte: k.punkte, datum: new Date().toISOString() }].slice(-20);
    schreibe(KEYS.profil, p);
    schreibe(KEYS.verlauf, v);
    melde();
  }

  function merkeLetzten(fallId: string) {
    schreibe(KEYS.letzter, fallId);
    melde();
  }

  function zuruecksetzen() {
    schreibe(KEYS.profil, {});
    schreibe(KEYS.verlauf, {});
    melde();
  }

  const bestwert = (id: string) => (verlauf[id]?.length ? Math.max(...verlauf[id].map((x) => x.punkte)) : null);

  return { profil, verlauf, letzter, geladen, bestwert, speichereKorrektur, merkeLetzten, zuruecksetzen };
}

export const meldeEntwurf = melde;

/* ---------- Eigener Fall (Übergabe zwischen /neu, Klausur- und Schritt-Modus) ---------- */

export type EigenerFall = { sachverhalt: string; fallfrage: string; hausarbeit: boolean; loesung?: string; fokus?: string[] };
const EIGEN_KEY = "gutachten-trainer:eigener-fall";

export function schreibeEigenenFall(f: EigenerFall) {
  try {
    sessionStorage.setItem(EIGEN_KEY, JSON.stringify(f));
  } catch {
    /* nicht verfügbar */
  }
}
export function leseEigenenFall(): EigenerFall | null {
  try {
    const v = sessionStorage.getItem(EIGEN_KEY);
    return v ? (JSON.parse(v) as EigenerFall) : null;
  } catch {
    return null;
  }
}

/* ---------- Datenexport und Löschung ---------- */

const PREFIX = "gutachten-trainer:";

export function exportiereAlles(): Record<string, unknown> {
  const daten: Record<string, unknown> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      if (k.startsWith(PREFIX) && !k.startsWith(`${PREFIX}__`)) daten[k.slice(PREFIX.length)] = lese(k, null);
    }
  } catch {
    /* nicht verfügbar */
  }
  return daten;
}

export function loescheAlles() {
  try {
    // Abgleich-Notizen behalten: So erkennt der Abgleich die Löschung und entfernt die Daten auch im Konto.
    Object.keys(localStorage).filter((k) => k.startsWith(PREFIX) && k !== `${PREFIX}__sync`).forEach((k) => localStorage.removeItem(k));
    sessionStorage.removeItem(EIGEN_KEY);
    melde();
  } catch {
    /* nicht verfügbar */
  }
  window.dispatchEvent(new Event("gutachten-trainer:lernstand"));
}
