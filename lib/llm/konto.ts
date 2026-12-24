import { AsyncLocalStorage } from "node:async_hooks";

/** Konto, dem die KI-Kosten der laufenden Anfrage zugerechnet werden, bei Campus-Mitgliedern auch der Kostentopf der Hochschule (siehe kostenBuchen in budget.ts). */
type Rechnung = { userId: string; campusTopf: string | null };
const konto = new AsyncLocalStorage<Rechnung>();

export const aktuellesKonto = () => konto.getStore() ?? null;
export const imKonto = <T>(userId: string, fn: () => Promise<T>, campusTopf: string | null = null): Promise<T> => konto.run({ userId, campusTopf }, fn);
