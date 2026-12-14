import type { DiagnoseFehler } from "./agenten/schemas";
import type { FallDB, LernerKonzept } from "./db/typen";

export const START_BEHERRSCHUNG = 0.3;
const FAKTOR_FEHLER = { gravierend: 0.6, mittel: 0.75, gering: 0.9 } as const;
const LERNRATE = 0.2;

/**
 * Beherrschung aktualisieren: steigt bei richtiger Anwendung (Richtung 1), fällt bei Fehlern
 * (je nach Schwere). Mehrere Fehler zum selben Konzept wirken einmal mit der stärksten Schwere.
 */
export function aktualisiere(
  alt: LernerKonzept[],
  fallKonzepte: string[],
  fehler: Pick<DiagnoseFehler, "konzept" | "schwere">[],
  richtig: string[],
  jetzt = new Date().toISOString()
): LernerKonzept[] {
  const nachId = new Map(alt.map((k) => [k.conceptId, k]));
  const betroffen = new Set([...fallKonzepte, ...richtig, ...fehler.map((f) => f.konzept).filter(Boolean) as string[]]);
  const geaendert: LernerKonzept[] = [];
  for (const id of betroffen) {
    const k = nachId.get(id) ?? { conceptId: id, beherrschung: START_BEHERRSCHUNG, letztePruefung: null, fehleranzahl: 0, notiz: null };
    const f = fehler.filter((x) => x.konzept === id);
    let b = k.beherrschung;
    if (f.length) {
      const schwerste = f.some((x) => x.schwere === "gravierend") ? "gravierend" : f.some((x) => x.schwere === "mittel") ? "mittel" : "gering";
      b = b * FAKTOR_FEHLER[schwerste];
    } else if (richtig.includes(id) || fallKonzepte.includes(id)) {
      b = b + LERNRATE * (1 - b);
    }
    geaendert.push({ ...k, beherrschung: Math.round(Math.max(0, Math.min(1, b)) * 1000) / 1000, letztePruefung: jetzt, fehleranzahl: k.fehleranzahl + f.length });
  }
  return geaendert;
}

/** Nächster Fall: der mit der niedrigsten mittleren Beherrschung seiner Konzepte (unbekannte Konzepte zählen mit dem Startwert). */
export function empfehleFall(faelle: FallDB[], konzepte: LernerKonzept[], ausschliessen: string[] = []): FallDB | null {
  const b = new Map(konzepte.map((k) => [k.conceptId, k.beherrschung]));
  const kandidaten = faelle.filter((f) => !ausschliessen.includes(f.id) && f.konzepte.length);
  if (!kandidaten.length) return null;
  const wert = (f: FallDB) => f.konzepte.reduce((s, id) => s + (b.get(id) ?? START_BEHERRSCHUNG), 0) / f.konzepte.length;
  return kandidaten.sort((x, y) => wert(x) - wert(y))[0];
}
