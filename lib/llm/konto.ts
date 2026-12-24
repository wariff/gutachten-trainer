import { AsyncLocalStorage } from "node:async_hooks";

/** Konto, dem die KI-Kosten der laufenden Anfrage zugerechnet werden (siehe kostenBuchen in budget.ts). */
const konto = new AsyncLocalStorage<string>();

export const aktuellesKonto = () => konto.getStore() ?? null;
export const imKonto = <T>(userId: string, fn: () => Promise<T>): Promise<T> => konto.run(userId, fn);
