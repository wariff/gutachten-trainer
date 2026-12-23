/**
 * Abgleich zwischen Gerät (localStorage, Rohwerte als JSON-Text) und Konto (Server).
 * „Basis“ = Stand beim letzten erfolgreichen Abgleich je Schlüssel (Prüfsumme lokal + Zeitstempel Server).
 * Nur wer sich seit der Basis geändert hat, gewinnt; ändern sich beide Seiten, wird zusammengeführt.
 */

export type Basis = Record<string, { h: string; t: string }>;
export type ServerDatum = { schluessel: string; wert: unknown; aktualisiertAm: string };

/** Schnelle Prüfsumme (FNV-1a, 32 Bit) + Länge – genügt zum Erkennen von Änderungen. */
export function pruefsumme(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `${(h >>> 0).toString(36)}.${s.length}`;
}

export const roh = (w: unknown) => JSON.stringify(w);
export function wertAus(r: string): unknown {
  try {
    return JSON.parse(r);
  } catch {
    return r;
  }
}

type Verlauf = Record<string, { punkte: number; datum: string }[]>;

/** Beide Seiten geändert: sinnvoll zusammenführen. */
export function zusammenfuehrenWert(schluessel: string, lokal: unknown, server: unknown): unknown {
  if (schluessel === "verlauf" && lokal && server && typeof lokal === "object" && typeof server === "object") {
    const a = lokal as Verlauf, b = server as Verlauf, out: Verlauf = {};
    for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const alle = [...(a[id] ?? []), ...(b[id] ?? [])];
      const eindeutig = [...new Map(alle.map((x) => [`${x.datum}|${x.punkte}`, x])).values()];
      out[id] = eindeutig.sort((x, y) => x.datum.localeCompare(y.datum)).slice(-20);
    }
    return out;
  }
  if (schluessel === "fehlerprofil" && lokal && server && typeof lokal === "object" && typeof server === "object") {
    const a = lokal as Record<string, number>, b = server as Record<string, number>;
    return Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, Math.max(a[k] ?? 0, b[k] ?? 0)]));
  }
  // Texte (Entwürfe, Gliederungen): der ausführlichere Stand gewinnt.
  if (typeof lokal === "string" && typeof server === "string") return lokal.length >= server.length ? lokal : server;
  return lokal; // sonst: Stand auf diesem Gerät
}

export type Ergebnis = {
  lokalSchreiben: Record<string, string>; // Schlüssel → Rohwert
  lokalLoeschen: string[];
  hochladen: Record<string, unknown>;
  serverLoeschen: string[];
  basis: Basis; // vorläufig; hochgeladene Schlüssel bekommen nach dem Upload den Server-Zeitstempel
};

export function abgleichen(lokal: Record<string, string>, server: ServerDatum[], basisAlt: Basis): Ergebnis {
  const s = new Map(server.map((d) => [d.schluessel, d]));
  const e: Ergebnis = { lokalSchreiben: {}, lokalLoeschen: [], hochladen: {}, serverLoeschen: [], basis: { ...basisAlt } };
  for (const k of new Set([...Object.keys(lokal), ...s.keys(), ...Object.keys(basisAlt)])) {
    const L = lokal[k], S = s.get(k), B = basisAlt[k];
    const lokalGeaendert = L !== undefined ? pruefsumme(L) !== B?.h : B !== undefined;
    const serverGeaendert = S ? S.aktualisiertAm !== B?.t : B !== undefined;

    if (!lokalGeaendert && !serverGeaendert) continue;
    if (!lokalGeaendert) {
      // Nur der Server hat sich geändert → übernehmen.
      if (S) {
        const r = roh(S.wert);
        e.lokalSchreiben[k] = r;
        e.basis[k] = { h: pruefsumme(r), t: S.aktualisiertAm };
      } else {
        if (L !== undefined) e.lokalLoeschen.push(k);
        delete e.basis[k];
      }
      continue;
    }
    if (!serverGeaendert) {
      // Nur das Gerät hat sich geändert → hochladen.
      if (L !== undefined) e.hochladen[k] = wertAus(L);
      else {
        if (S) e.serverLoeschen.push(k);
        delete e.basis[k];
      }
      continue;
    }
    // Beide geändert.
    if (L !== undefined && S) {
      const w = zusammenfuehrenWert(k.split(":")[0], wertAus(L), S.wert);
      const r = roh(w);
      if (r !== L) e.lokalSchreiben[k] = r;
      e.hochladen[k] = w;
    } else if (S) {
      // Auf dem Gerät gelöscht, im Konto weiter bearbeitet → Konto-Stand behalten.
      const r = roh(S.wert);
      e.lokalSchreiben[k] = r;
      e.basis[k] = { h: pruefsumme(r), t: S.aktualisiertAm };
    } else if (L !== undefined) {
      e.hochladen[k] = wertAus(L);
    } else {
      delete e.basis[k];
    }
  }
  return e;
}

/** Laufende Änderungen auf dem Gerät seit der Basis (ohne Server-Abfrage). */
export function lokaleAenderungen(lokal: Record<string, string>, basis: Basis) {
  const hochladen: Record<string, unknown> = {};
  const loeschen: string[] = [];
  for (const [k, r] of Object.entries(lokal)) if (pruefsumme(r) !== basis[k]?.h) hochladen[k] = wertAus(r);
  for (const k of Object.keys(basis)) if (lokal[k] === undefined) loeschen.push(k);
  return { hochladen, loeschen };
}
