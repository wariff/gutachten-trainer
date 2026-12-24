/** Bewertungsraster (Gewichte an BenGER angelehnt). Summe: 100 Rohpunkte. */
export const RASTER = [
  { id: "ergebnis", label: "Vertretbare Ergebnisse", max: 15 },
  { id: "probleme", label: "Problemerkennung/Vollständigkeit", max: 15 },
  { id: "normen", label: "Normen & Anspruchsgrundlagen", max: 10 },
  { id: "kenntnis", label: "Rechtskenntnis/Definitionen", max: 10 },
  { id: "subsumtion", label: "Subsumtion am Sachverhalt", max: 15 },
  { id: "schwerpunkt", label: "Schwerpunktsetzung/Argumentation", max: 15 },
  { id: "stil", label: "Gutachtenstil (Obersatz bis Ergebnis)", max: 10 },
  { id: "aufbau", label: "Aufbau/Gliederung", max: 5 },
  { id: "sprache", label: "Sprache/Fachterminologie", max: 5 },
] as const;

export type RasterId = (typeof RASTER)[number]["id"];
export const RASTER_IDS = RASTER.map((r) => r.id) as RasterId[];
export const RASTER_SUMME = RASTER.reduce((s, r) => s + r.max, 0);
