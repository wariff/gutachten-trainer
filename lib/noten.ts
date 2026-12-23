/** Notenberechnung – IMMER deterministisch im Code, nie durch das Modell. */

export const NOTENSTUFEN = [
  { min: 16, max: 18, label: "sehr gut", text: "besonders hervorragende Leistung" },
  { min: 13, max: 15, label: "gut", text: "erheblich über den durchschnittlichen Anforderungen" },
  { min: 10, max: 12, label: "vollbefriedigend", text: "über den durchschnittlichen Anforderungen" },
  { min: 7, max: 9, label: "befriedigend", text: "in jeder Hinsicht durchschnittlichen Anforderungen entsprechend" },
  { min: 4, max: 6, label: "ausreichend", text: "trotz Mängeln durchschnittlichen Anforderungen noch entsprechend" },
  { min: 1, max: 3, label: "mangelhaft", text: "an erheblichen Mängeln leidend, im Ganzen nicht mehr brauchbar" },
  { min: 0, max: 0, label: "ungenügend", text: "völlig unbrauchbar" },
] as const;

/**
 * Rohpunkte (0–100) → Punkte (0–18). Nicht-linear, 4 Punkte ab 50 Rohpunkten (BenGER-Konvention).
 * Schwellen sind ein Vorschlag aus dem Bauplan; maßgeblich ist, dass sie hier getestet festliegen.
 */
export const SCHWELLEN: ReadonlyArray<readonly [number, number]> = [
  [95, 18], [90, 17], [86, 16], [82, 15], [78, 14], [74, 13], [70, 12], [66, 11], [63, 10],
  [60, 9], [57, 8], [54, 7], [52, 6], [51, 5], [50, 4], [40, 3], [30, 2], [20, 1], [0, 0],
];

export function rohpunkteZuNote(rp: number): number {
  const wert = Number.isFinite(rp) ? Math.max(0, Math.min(100, rp)) : 0;
  return SCHWELLEN.find(([s]) => wert >= s)![1];
}

/** Übungseinschätzung als Spanne ±1 Punkt (Korrekturen streuen auch bei Menschen stark). */
export function notenSpanne(rp: number): { min: number; max: number; mitte: number } {
  const mitte = rohpunkteZuNote(rp);
  return { min: Math.max(0, mitte - 1), max: Math.min(18, mitte + 1), mitte };
}

export function notenstufe(punkte: number) {
  return NOTENSTUFEN.find((n) => punkte >= n.min && punkte <= n.max) ?? NOTENSTUFEN[NOTENSTUFEN.length - 1];
}
