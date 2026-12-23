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
    vorteile: ["1 Rep-Fallbesprechung pro Monat", "3 Auswertungen pro Monat", "3 geführte Trainings pro Monat", "Fallbibliothek, Fehlerprofil, Leitfaden", "Tutor-Gespräch, Musterlösungen und Nachbereitung", "Text-Eingabe"],
  },
  plus: {
    name: "Plus", preisMonat: 9.9, preisJahr: 69,
    limits: { auswertung: 20, training: 30, ocr_seiten: 0, rep: 10 },
    uploads: "dokumente", plugin: true,
    vorteile: ["10 Rep-Fallbesprechungen pro Monat", "20 Auswertungen pro Monat", "30 geführte Trainings pro Monat", "Eigene Sachverhalte als PDF oder Word", "Alles aus Free", "Claude-Plugin"],
  },
  campus: {
    name: "Campus", preisMonat: null, preisJahr: null,
    limits: { auswertung: 60, training: 60, ocr_seiten: 150, rep: 30 },
    uploads: "alle", plugin: true,
    vorteile: ["Lizenz deiner Hochschule", "Umfang wie Examen", "Fälle deines Kurses"],
  },
  examen: {
    name: "Examen", preisMonat: 19.9, preisJahr: 149,
    limits: { auswertung: 60, training: 60, ocr_seiten: 150, rep: 30 },
    uploads: "alle", plugin: true,
    vorteile: ["30 Rep-Fallbesprechungen pro Monat", "60 Auswertungen pro Monat", "60 geführte Trainings pro Monat", "Handschrift-Erkennung (150 Seiten/Monat)", "Alles aus Plus"],
  },
};

/** Stripe-Preise werden über lookup_keys gefunden (angelegt mit npm run stripe:setup). */
export const PREIS_KEYS = {
  plus_monat: { plan: "plus", intervall: "month", betrag: 990 },
  plus_jahr: { plan: "plus", intervall: "year", betrag: 6900 },
  examen_monat: { plan: "examen", intervall: "month", betrag: 1990 },
  examen_jahr: { plan: "examen", intervall: "year", betrag: 14900 },
} as const;
export type PreisKey = keyof typeof PREIS_KEYS;
export const lookupKey = (k: PreisKey) => `gt_${k}`;
export const planAusLookupKey = (lk: string | null | undefined): Plan | null => {
  const k = lk?.replace(/^gt_/, "") as PreisKey | undefined;
  return k && k in PREIS_KEYS ? PREIS_KEYS[k].plan : null;
};

export const euro = (n: number) => n.toLocaleString("de-DE", { style: "currency", currency: "EUR", minimumFractionDigits: n % 1 ? 2 : 0 });
