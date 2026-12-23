import type { RasterId } from "./wissen/raster";

export const FEHLERKATEGORIEN = [
  "urteilsstil", "obersatz", "definition", "subsumtion", "ergebnis", "aufbau", "schwerpunkt", "materiell", "sprache",
] as const;

export type Fehlerkategorie = (typeof FEHLERKATEGORIEN)[number];

export const KATEGORIE_LABEL: Record<Fehlerkategorie, string> = {
  urteilsstil: "Urteilsstil statt Gutachtenstil",
  obersatz: "Obersatz fehlt/unpräzise",
  definition: "Definition fehlt/falsch",
  subsumtion: "Subsumtion zu dünn",
  ergebnis: "Ergebnis fehlt/unklar",
  aufbau: "Aufbaufehler",
  schwerpunkt: "Falsche Schwerpunktsetzung",
  materiell: "Materiell-rechtlicher Fehler",
  sprache: "Sprache/Ausdruck",
};

export type Schwere = "gravierend" | "mittel" | "gering" | "positiv";

export const SCHWERE_LABEL: Record<Schwere, string> = {
  gravierend: "gravierend",
  mittel: "mittel",
  gering: "gering",
  positiv: "gut",
};

export type Randbemerkung = {
  zeile: number;
  kategorie: Fehlerkategorie | "lob";
  schwere: Schwere;
  fehlerId: string | null;
  kommentar: string;
  vertretbar: boolean;
  formulierungsgeruest: string | null;
};

/** Antwort der Korrektur-Route. Punkte berechnet der Server aus den Rohpunkten. */
export type Korrektur = {
  rohpunkte: Record<RasterId, { punkte: number; begruendung: string }>;
  rohpunkteSumme: number;
  punkte: number;
  spanne: { min: number; max: number };
  votum: string;
  staerken: string[];
  randbemerkungen: Randbemerkung[];
  uebersehen: string[];
  empfehlungen: string[];
  erwartungshorizontUnsicher: boolean;
  methodikModus: boolean;
  /** Nur im Free-Plan: Teile der Korrektur sind ausgeblendet (Vorschau aufs Abo). */
  vorschau?: { versteckt: number; schwere: Record<"gravierend" | "mittel" | "gering", number> };
};

export function nummeriere(text: string) {
  return text
    .split("\n")
    .map((z, i) => `${i + 1}: ${z}`)
    .join("\n");
}
