/**
 * Angaben zum Betreiber – EINMAL hier eintragen, sie erscheinen in Impressum, Datenschutz und AGB.
 * Solange Platzhalter in [eckigen Klammern] stehen, zeigen die Seiten einen Entwurfs-Hinweis.
 */
export const BETREIBER = {
  name: "[Vorname Nachname]",
  firma: "Gutachten-Trainer",
  anschrift: ["[Straße Hausnummer]", "[PLZ Ort]", "Deutschland"],
  email: "info@gutachten-trainer.de",
  telefon: "[optional: Telefonnummer]",
  /** Bei Kleinunternehmerregelung (§ 19 UStG) true lassen, sonst USt-IdNr. eintragen. */
  kleinunternehmer: true,
  ustId: "[USt-IdNr., falls vorhanden]",
  verantwortlichInhalt: "[Vorname Nachname, Anschrift wie oben]",
  stand: "Dezember 2026",
};

export const istEntwurf = () => JSON.stringify(BETREIBER).includes("[");
