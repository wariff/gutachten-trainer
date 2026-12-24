import { KONZEPTE } from "../konzepte";

/** Hint-Stufe 1: Eselsbrücken – ohne LLM-Aufruf, kostenlos. */
export const ESELSBRUECKEN = [
  { schema: "anspruch", text: "Wer will was von wem woraus?" },
  { schema: "anspruch", text: "Entstanden, untergegangen, durchsetzbar: erst bauen, dann zerstören, dann blockieren." },
  { schema: "anspruchsreihenfolge", text: "Vertrag zuerst, dann vertragsähnlich (c.i.c.), GoA, dinglich (EBV), Delikt, Bereicherung." },
  { schema: "gutachtenstil", text: "O-D-S-E: Obersatz, Definition, Subsumtion, Ergebnis. Das Ergebnis kommt immer zuletzt." },
  { schema: "gutachtenstil", text: "Problem = Gutachten, Selbstverständliches = ein Satz." },
  { schema: "strafrecht", text: "Tatbestand, Rechtswidrigkeit, Schuld: Tat? Erlaubt? Vorwerfbar?" },
  { schema: "strafrecht", text: "Erst objektiv, dann subjektiv: erst die Außenwelt, dann der Kopf." },
  { schema: "§242", text: "Fremd, beweglich, Sache, weggenommen. Dazu Vorsatz und Zueignungsabsicht." },
  { schema: "wegnahme", text: "Wegnahme = Bruch fremden + Begründung neuen Gewahrsams." },
  { schema: "versuch", text: "Vorprüfung (nicht vollendet, Versuch strafbar), Tatentschluss, unmittelbares Ansetzen." },
  { schema: "zulaessigkeit_vwgo", text: "Weg, Art, Befugnis, Vorverfahren, Frist, Beteiligte, Gericht." },
  { schema: "grundrechte", text: "Schutzbereich, Eingriff, Rechtfertigung (Schranke, Schranken-Schranke, Verhältnismäßigkeit)." },
  { schema: "verhaeltnismaessigkeit", text: "Legitimer Zweck, geeignet, erforderlich, angemessen." },
  { schema: "meinungsstreit", text: "Nur streiten, wenn es einen Unterschied macht." },
  { schema: "urteil", text: "Urteil = „denn“, Gutachten = „also“." },
] as const;

/** Merksätze zu einem Konzept mit dieser ID oder diesem Paragraphen (z. B. „anfechtung“, „§263“). */
function merksaetze(s: string): string[] {
  const nr = s.match(/§\s*(\d+[a-z]?)/)?.[1];
  return KONZEPTE.filter((k) => k.id === s.replace(/[\s-]+/g, "_") || (nr && new RegExp(`§§? ${nr}\\b`).test(k.name))).map((k) => k.merksatz);
}

/** Passende Eselsbrücken zu einem Schema; Gutachtenstil als Rückfall. */
export function eselsbrueckenFuer(schema: string): string[] {
  const s = schema.toLowerCase().trim();
  const treffer: string[] = ESELSBRUECKEN.filter((e) => s.includes(e.schema.toLowerCase()) || e.schema.toLowerCase().includes(s)).map((e) => e.text);
  const alle = treffer.length ? treffer : merksaetze(s);
  return alle.length ? alle : ESELSBRUECKEN.filter((e) => e.schema === "gutachtenstil").map((e) => e.text);
}
