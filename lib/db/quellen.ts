import type { BesuchQuelle, KiKosten } from "./typen";

/** Tageswerte je Quelle zusammenzählen. */
export function quellenSumme(zeilen: BesuchQuelle[]): BesuchQuelle[] {
  const m = new Map<string, BesuchQuelle>();
  for (const { quelle, besucher, konten } of zeilen) {
    const q = m.get(quelle) ?? { quelle, besucher: 0, konten: 0 };
    m.set(quelle, { quelle, besucher: q.besucher + besucher, konten: q.konten + konten });
  }
  return [...m.values()];
}

/** Einzelne KI-Aufrufe je Aufgabe zusammenzählen, teuerste zuerst. */
export function kostenSumme(zeilen: { route: string; kostenCent: number }[]): KiKosten[] {
  const m = new Map<string, KiKosten>();
  for (const { route, kostenCent } of zeilen) {
    const k = m.get(route) ?? { route, aufrufe: 0, kostenCent: 0 };
    m.set(route, { route, aufrufe: k.aufrufe + 1, kostenCent: k.kostenCent + kostenCent });
  }
  return [...m.values()].sort((a, b) => b.kostenCent - a.kostenCent);
}
