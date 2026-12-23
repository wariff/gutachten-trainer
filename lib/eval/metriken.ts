/** Metriken für das Goldstandard-Set (Gates laut Bauplan: Löser ≥ 90 % der Prüfpunkte, Diagnose ≥ 80 % der Fehler). */
import type { LoeserAusgabe } from "../agenten/schemas";

const norm = (s: string) => s.toLowerCase().replace(/[^a-zäöüß0-9§ ]/g, " ").replace(/\s+/g, " ").trim();

/** Anteil der Skizzen-Prüfpunkte (Stichworte), die in der Musterlösung vorkommen. */
export function loeserAbdeckung(loesung: LoeserAusgabe, pruefpunkte: string[]): number {
  if (!pruefpunkte.length) return 1;
  const text = norm(loesung.pruefungspunkte.map((p) => `${p.titel} ${p.obersatz} ${p.definition ?? ""} ${p.subsumtion} ${p.normen.join(" ")}`).join(" "));
  return pruefpunkte.filter((p) => norm(p).split(" ").every((w) => text.includes(w))).length / pruefpunkte.length;
}

/** Normzitate der Lösung, die nicht in der erlaubten Liste stehen (Skizze bzw. norm_lookup-Treffer). */
export function fremdeNormen(loesung: LoeserAusgabe, erlaubt: string[]): string[] {
  const ok = new Set(erlaubt.map(norm));
  return [...new Set(loesung.pruefungspunkte.flatMap((p) => p.normen))].filter((n) => !ok.has(norm(n)));
}

export type Markierung = { zeile: number | null; typ: string };

/** Recall: vom Korrektor markierte Fehler, die der Agent findet (gleicher Typ, Zeile ±2 oder ohne Zeile). */
export function diagnoseVergleich(korrektor: Markierung[], agent: Markierung[], toleranz = 2) {
  const passt = (a: Markierung, b: Markierung) => a.typ === b.typ && (a.zeile == null || b.zeile == null || Math.abs(a.zeile - b.zeile) <= toleranz);
  const gefunden = korrektor.filter((k) => agent.some((a) => passt(k, a))).length;
  const falsch = agent.filter((a) => !korrektor.some((k) => passt(k, a))).length;
  return {
    recall: korrektor.length ? gefunden / korrektor.length : 1,
    falschmeldungen: agent.length ? falsch / agent.length : 0,
  };
}

export const punkteAbweichung = (agent: number, korrektor: number) => Math.abs(agent - korrektor);
