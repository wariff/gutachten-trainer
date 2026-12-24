/**
 * Angaben zum Betreiber – EINMAL hier eintragen, sie erscheinen in Impressum, Datenschutz und AGB.
 * Solange Platzhalter in [eckigen Klammern] stehen, zeigen die Seiten einen Entwurfs-Hinweis.
 */
export const BETREIBER = {
  name: "Sharif Ibrahim",
  firma: "Gutachten-Trainer",
  anschrift: ["Straße des 18. Oktober 11", "04103 Leipzig", "Deutschland"],
  email: "info@gutachten-trainer.de",
  /** Freiwillig; leer lassen, wenn keine Nummer erscheinen soll. */
  telefon: "",
  /** Nach der Gewerbeanmeldung eintragen: true bei Kleinunternehmerregelung (§ 19 UStG), sonst false und USt-IdNr. null = noch offen. */
  kleinunternehmer: null as boolean | null,
  ustId: "",
  verantwortlichInhalt: "Sharif Ibrahim, Anschrift wie oben",
  stand: "Dezember 2026",
};

export const istEntwurf = () => Object.values(BETREIBER).flat().some((w) => typeof w === "string" && w.startsWith("["));
