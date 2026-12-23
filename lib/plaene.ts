/** Pläne und Kontingente (pro Kalendermonat). Preise: Endpreise in Euro. */
export type Plan = "free" | "plus" | "examen" | "campus";
export type Kontingentart = "auswertung" | "training" | "ocr_seiten" | "rep";

export const PLAENE: Record<Plan, {
  name: string;
  preisMonat: number | null;
  preisJahr: number | null;
  limits: Record<Kontingentart, number>;
  uploads: "keine" | "dokumente" | "alle";
  plugin: boolean;
  vorteile: string[];
}> = {
  free: {
    name: "Free", preisMonat: null, preisJahr: null,
    limits: { auswertung: 3, training: 3, ocr_seiten: 0, rep: 1 },
    uploads: "keine", plugin: false,
    vorteile: ["3 Kurzkorrekturen pro Monat (Punkte + 3 wichtigste Anmerkungen)", "1 Rep-Fallbesprechung pro Monat", "3 geführte Trainings pro Monat", "Fallbibliothek, Fehlerprofil, Leitfaden", "Text-Eingabe"],
  },
  plus: {
    name: "Plus", preisMonat: 13.9, preisJahr: 99,
    limits: { auswertung: 20, training: 30, ocr_seiten: 0, rep: 10 },
    uploads: "dokumente", plugin: true,
    vorteile: ["20 vollständige Korrekturen pro Monat", "Musterlösungen und Tutor-Gespräch", "10 Rep-Fallbesprechungen pro Monat", "30 geführte Trainings pro Monat", "Eigene Sachverhalte als PDF oder Word", "Claude-Plugin"],
  },
  campus: {
    name: "Campus", preisMonat: null, preisJahr: null,
    limits: { auswertung: 60, training: 60, ocr_seiten: 150, rep: 30 },
    uploads: "alle", plugin: true,
    vorteile: ["Lizenz deiner Hochschule", "Umfang wie Examen", "Fälle deines Kurses"],
  },
  examen: {
    name: "Examen", preisMonat: 17.9, preisJahr: 129,
    limits: { auswertung: 60, training: 60, ocr_seiten: 150, rep: 30 },
    uploads: "alle", plugin: true,
    vorteile: ["60 vollständige Korrekturen pro Monat", "30 Rep-Fallbesprechungen pro Monat", "60 geführte Trainings pro Monat", "Handschrift-Erkennung (150 Seiten/Monat)", "Klausur-Nachbereitung", "Alles aus Plus"],
  },
};

/** Stripe-Preise werden über lookup_keys gefunden (angelegt mit npm run stripe:setup). */
export const PREIS_KEYS = {
  plus_monat: { plan: "plus", intervall: "month", betrag: 1390 },
  plus_jahr: { plan: "plus", intervall: "year", betrag: 9900 },
  examen_monat: { plan: "examen", intervall: "month", betrag: 1790 },
  examen_jahr: { plan: "examen", intervall: "year", betrag: 12900 },
} as const;
export type PreisKey = keyof typeof PREIS_KEYS;
export const lookupKey = (k: PreisKey) => `gt_${k}`;
export const planAusLookupKey = (lk: string | null | undefined): Plan | null => {
  const k = lk?.replace(/^gt_/, "") as PreisKey | undefined;
  return k && k in PREIS_KEYS ? PREIS_KEYS[k].plan : null;
};

export const euro = (n: number) => n.toLocaleString("de-DE", { style: "currency", currency: "EUR", minimumFractionDigits: n % 1 ? 2 : 0 });
