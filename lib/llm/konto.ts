import { AsyncLocalStorage } from "node:async_hooks";

/** Konto, dem die KI-Kosten der laufenden Anfrage zugerechnet werden, bei Campus-Mitgliedern auch der Kostentopf der Hochschule (siehe kostenBuchen in budget.ts). */
/** `zeitraum`: Beginn des laufenden Monatszeitraums. `punkte`: Kosten gehen vom KI-Budget eingesetzter Punkte ab. */
export type Rechnung = { userId: string; zeitraum: string; campusTopf: string | null; punkte: boolean };
const konto = new AsyncLocalStorage<Rechnung>();

export const aktuellesKonto = () => konto.getStore() ?? null;
export const imKonto = <T>(r: Rechnung, fn: () => Promise<T>): Promise<T> => konto.run(r, fn);
