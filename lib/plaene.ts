/** Pläne und Kontingente (pro Monat ab Abo-Beginn, siehe lib/zeitraum.ts). Preise: Endpreise in Euro. */
export type Plan = "free" | "plus" | "examen" | "campus";
export type Kontingentart = "auswertung" | "eigen" | "training" | "ocr_seiten" | "rep";

/** Rückfragen an den Tutor je Korrektur und Antworten je Rep-Fallbesprechung (in allen Plänen gleich). */
export const TUTOR_FRAGEN_JE_KORREKTUR = 3;
export const REP_ANTWORTEN = 20;

export const PLAENE: Record<Plan, {
  name: string;
  preisMonat: number | null;
  preisJahr: number | null;
  limits: Record<Kontingentart, number>;
  /** Obergrenze der tatsächlichen KI-Kosten je Konto und Monat in Cent. Reicht bei üblicher Textlänge für alle Kontingente. */
  deckelCent: number;
  uploads: "keine" | "dokumente" | "alle";
  plugin: boolean;
  vorteile: string[];
}> = {
  free: {
    name: "Free", preisMonat: null, preisJahr: null,
    limits: { auswertung: 3, eigen: 1, training: 3, ocr_seiten: 0, rep: 1 }, deckelCent: 300,
    uploads: "keine", plugin: false,
    vorteile: ["3 Kurzkorrekturen pro Monat (Punkte + 3 wichtigste Anmerkungen), davon 1 zu einem eigenen Sachverhalt", "1 Rep-Fallbesprechung pro Monat", "3 geführte Trainings pro Monat", "Fallbibliothek, Fehlerprofil, Leitfaden", "Text-Eingabe"],
  },
  plus: {
    name: "Plus", preisMonat: 16.9, preisJahr: 169,
    limits: { auswertung: 12, eigen: 1, training: 15, ocr_seiten: 0, rep: 2 }, deckelCent: 1100,
    uploads: "dokumente", plugin: true,
    vorteile: ["12 vollständige Korrekturen pro Monat, davon 1 zu einem eigenen Sachverhalt", "Musterlösungen und 3 Rückfragen an den Tutor je Korrektur", "2 Rep-Fallbesprechungen pro Monat", "15 geführte Trainings pro Monat", "Eigene Sachverhalte als PDF oder Word", "Claude-Plugin"],
  },
  campus: {
    name: "Campus", preisMonat: null, preisJahr: null,
    // Unter Plus: Die Hochschule zahlt je Platz deutlich weniger. Zusätzlich gilt der gemeinsame Kostentopf (campusTopfCent).
    limits: { auswertung: 3, eigen: 0, training: 5, ocr_seiten: 0, rep: 1 }, deckelCent: 600,
    uploads: "dokumente", plugin: true,
    vorteile: ["Lizenz deiner Hochschule", "3 vollständige Korrekturen, 5 geführte Trainings und 1 Rep-Fallbesprechung pro Monat", "Fälle deines Kurses"],
  },
  examen: {
    name: "Examen", preisMonat: 28.9, preisJahr: 289,
    limits: { auswertung: 25, eigen: 2, training: 30, ocr_seiten: 60, rep: 4 }, deckelCent: 1900,
    uploads: "alle", plugin: true,
    vorteile: ["25 vollständige Korrekturen pro Monat, davon 2 zu eigenen Sachverhalten", "4 Rep-Fallbesprechungen pro Monat", "30 geführte Trainings pro Monat", "Handschrift-Erkennung (60 Seiten/Monat)", "Klausur-Nachbereitung", "Alles aus Plus"],
  },
};

/** Stripe-Preise werden über lookup_keys gefunden (angelegt mit npm run stripe:setup). */
export const PREIS_KEYS = {
  plus_monat: { plan: "plus", intervall: "month", betrag: 1690 },
  plus_jahr: { plan: "plus", intervall: "year", betrag: 16900 },
  examen_monat: { plan: "examen", intervall: "month", betrag: 2890 },
  examen_jahr: { plan: "examen", intervall: "year", betrag: 28900 },
} as const;
export type PreisKey = keyof typeof PREIS_KEYS;
export const lookupKey = (k: PreisKey | PaketKey) => `gt_${k}`;
export const planAusLookupKey = (lk: string | null | undefined): Plan | null => {
  const k = lk?.replace(/^gt_/, "") as PreisKey | undefined;
  return k && k in PREIS_KEYS ? PREIS_KEYS[k].plan : null;
};

/** Punkte zum Nachkaufen, wenn das Kontingent oder die Kostengrenze erreicht ist (nicht in Free). Beträge in Cent. */
export const PUNKTE_PAKETE = {
  punkte_10: { punkte: 10, betrag: 499 },
  punkte_25: { punkte: 25, betrag: 999 },
} as const;
export type PaketKey = keyof typeof PUNKTE_PAKETE;
/** Preis je Vorgang. Ein eigener Sachverhalt braucht eine Korrektur und eine neue Musterlösung, zusammen 10 Punkte. */
export const PUNKTE_PREIS: Partial<Record<Kontingentart, number>> = { training: 1, auswertung: 3, eigen: 7, rep: 12 };
/** Höchstens so viel KI-Kosten deckt ein Punkt. Liegt unter dem Nettoerlös je Punkt in jedem Paket. */
export const PUNKT_DECKEL_CENT = 25;

export const euro = (n: number) => n.toLocaleString("de-DE", { style: "currency", currency: "EUR", minimumFractionDigits: n % 1 ? 2 : 0 });
