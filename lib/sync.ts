"use client";

import { abgleichen, lokaleAenderungen, pruefsumme, roh, type Basis, type ServerDatum } from "./sync-logik";
import { MAX_PRO_ANFRAGE, SYNC_PREFIX, synchronisierbar } from "./sync-regeln";

/**
 * Geräteübergreifender Lernstand: Für angemeldete Konten wird alles unter „gutachten-trainer:“
 * (außer Menü-Einstellungen) mit dem Konto abgeglichen. Anonym bleibt alles nur auf dem Gerät.
 */

const META = `${SYNC_PREFIX}__sync`;
const EVENT = "gutachten-trainer:lernstand";
export const SYNC_EVENT = "gutachten-trainer:sync";

type Meta = { konto: string | null; basis: Basis };

function metaLesen(): Meta {
  try {
    const m = JSON.parse(localStorage.getItem(META) ?? "null");
    if (m && typeof m === "object") return { konto: m.konto ?? null, basis: m.basis ?? {} };
  } catch {
    /* defekt → neu */
  }
  return { konto: null, basis: {} };
}
const metaSchreiben = (m: Meta) => {
  try {
    localStorage.setItem(META, JSON.stringify(m));
  } catch {
    /* voll */
  }
};

function lokaleDaten(): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const voll = localStorage.key(i)!;
    if (!voll.startsWith(SYNC_PREFIX)) continue;
    const k = voll.slice(SYNC_PREFIX.length);
    if (!synchronisierbar(k)) continue;
    const v = localStorage.getItem(voll);
    if (v !== null) out[k] = v;
  }
  return out;
}

function lokalLeeren() {
  for (const k of Object.keys(lokaleDaten())) localStorage.removeItem(SYNC_PREFIX + k);
  localStorage.removeItem(META);
}

async function hochladen(setzen: Record<string, unknown>, loeschen: string[], keepalive = false): Promise<string | null> {
  // In Paketen, damit große Bestände (viele Entwürfe) die Grenze pro Anfrage nicht sprengen.
  const eintraege = Object.entries(setzen);
  const pakete: { setzen: Record<string, unknown>; loeschen: string[] }[] = [];
  for (let i = 0; i < eintraege.length; i += MAX_PRO_ANFRAGE) pakete.push({ setzen: Object.fromEntries(eintraege.slice(i, i + MAX_PRO_ANFRAGE)), loeschen: [] });
  for (let i = 0; i < loeschen.length; i += MAX_PRO_ANFRAGE) pakete.push({ setzen: {}, loeschen: loeschen.slice(i, i + MAX_PRO_ANFRAGE) });
  let zeit: string | null = null;
  for (const p of pakete) {
    const r = await fetch("/api/sync", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p), keepalive });
    if (!r.ok) return null;
    zeit = ((await r.json()) as { zeit: string }).zeit;
  }
  return zeit;
}

let laeuft: Promise<void> | null = null;
let angemeldet = false;

/** Vollständiger Abgleich: Konto laden, zusammenführen, Änderungen hochladen. */
export function abgleich(): Promise<void> {
  if (laeuft) return laeuft;
  laeuft = (async () => {
    const r = await fetch("/api/sync", { cache: "no-store" }).catch(() => null);
    if (!r) return;
    const meta = metaLesen();
    if (r.status === 401) {
      angemeldet = false;
      // Abgemeldet: Daten des Kontos nicht auf dem (evtl. geteilten) Gerät liegen lassen – sie sind im Konto gesichert.
      if (meta.konto) {
        lokalLeeren();
        window.dispatchEvent(new Event(EVENT));
      }
      return;
    }
    if (!r.ok) return;
    const d = (await r.json()) as { konto: string; daten: ServerDatum[] };
    angemeldet = true;
    // Anderes Konto als zuletzt auf diesem Gerät: dessen Daten nicht mischen.
    if (meta.konto && meta.konto !== d.konto) {
      lokalLeeren();
      meta.basis = {};
    }
    const e = abgleichen(lokaleDaten(), d.daten, meta.basis);
    for (const [k, v] of Object.entries(e.lokalSchreiben)) localStorage.setItem(SYNC_PREFIX + k, v);
    for (const k of e.lokalLoeschen) localStorage.removeItem(SYNC_PREFIX + k);
    const basis = e.basis;
    if (Object.keys(e.hochladen).length || e.serverLoeschen.length) {
      const zeit = await hochladen(e.hochladen, e.serverLoeschen);
      if (zeit) {
        for (const [k, w] of Object.entries(e.hochladen)) basis[k] = { h: pruefsumme(roh(w)), t: zeit };
        for (const k of e.serverLoeschen) delete basis[k];
      }
    }
    metaSchreiben({ konto: d.konto, basis });
    if (Object.keys(e.lokalSchreiben).length || e.lokalLoeschen.length) {
      window.dispatchEvent(new Event(EVENT));
      window.dispatchEvent(new Event(SYNC_EVENT));
    }
  })().finally(() => {
    laeuft = null;
  });
  return laeuft;
}

/** Nur lokale Änderungen hochladen (häufig, ohne den Server-Stand zu laden). */
async function sichern(keepalive = false) {
  if (!angemeldet || laeuft) return;
  const meta = metaLesen();
  const { hochladen: neu, loeschen } = lokaleAenderungen(lokaleDaten(), meta.basis);
  if (!Object.keys(neu).length && !loeschen.length) return;
  const zeit = await hochladen(neu, loeschen, keepalive).catch(() => null);
  if (!zeit) return;
  const aktuell = metaLesen();
  for (const [k, w] of Object.entries(neu)) aktuell.basis[k] = { h: pruefsumme(roh(w)), t: zeit };
  for (const k of loeschen) delete aktuell.basis[k];
  metaSchreiben(aktuell);
}

let gestartet = false;
/** Einmal pro Seite starten (Shell). */
export function syncStarten() {
  if (gestartet || typeof window === "undefined") return;
  gestartet = true;
  void abgleich();
  const intervall = window.setInterval(() => void sichern(), 15_000);
  let wartet: number | undefined;
  const bald = () => {
    window.clearTimeout(wartet);
    wartet = window.setTimeout(() => void sichern(), 2_000);
  };
  window.addEventListener(EVENT, bald);
  window.addEventListener("gutachten-trainer:geschrieben", bald);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void sichern(true);
    else void abgleich(); // zurück auf der Seite: Stand anderer Geräte holen
  });
  window.addEventListener("pagehide", () => void sichern(true));
  void intervall;
}
