import type { BesuchQuelle } from "./typen";

/** Tageswerte je Quelle zusammenzählen. */
export function quellenSumme(zeilen: BesuchQuelle[]): BesuchQuelle[] {
  const m = new Map<string, BesuchQuelle>();
  for (const { quelle, besucher, konten } of zeilen) {
    const q = m.get(quelle) ?? { quelle, besucher: 0, konten: 0 };
    m.set(quelle, { quelle, besucher: q.besucher + besucher, konten: q.konten + konten });
  }
  return [...m.values()];
}
