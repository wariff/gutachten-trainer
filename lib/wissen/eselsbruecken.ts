/** Hint-Stufe 1: Eselsbrücken – ohne LLM-Aufruf, kostenlos. */
export const ESELSBRUECKEN = [
  { schema: "anspruch", text: "Wer will was von wem woraus?" },
  { schema: "anspruch", text: "Entstanden – untergegangen – durchsetzbar: Erst bauen, dann zerstören, dann blockieren." },
  { schema: "anspruchsreihenfolge", text: "Vertrag vor Gesetz: Vertrag → vertragsähnlich (c.i.c.) → GoA → dinglich (EBV) → Delikt → Bereicherung." },
  { schema: "gutachtenstil", text: "O-D-S-E: Obersatz, Definition, Subsumtion, Ergebnis – das Ergebnis kommt immer zuletzt." },
  { schema: "gutachtenstil", text: "Problem = Gutachten, Selbstverständliches = ein Satz." },
  { schema: "strafrecht", text: "TB – RW – Schuld: Tat? Erlaubt? Vorwerfbar?" },
  { schema: "strafrecht", text: "Erst objektiv, dann subjektiv – erst Außenwelt, dann Kopf." },
  { schema: "§242", text: "Fremd, beweglich, Sache, weggenommen – plus Vorsatz und Zueignungsabsicht." },
  { schema: "wegnahme", text: "Wegnahme = Bruch fremden + Begründung neuen Gewahrsams." },
  { schema: "versuch", text: "Vorprüfung (nicht vollendet, strafbar) → Tatentschluss → unmittelbares Ansetzen." },
  { schema: "zulaessigkeit_vwgo", text: "Weg – Art – Befugnis – Vorverfahren – Frist – Beteiligte – Gericht." },
  { schema: "grundrechte", text: "Schutzbereich – Eingriff – Rechtfertigung (Schranke, Schranken-Schranke, Verhältnismäßigkeit)." },
  { schema: "verhaeltnismaessigkeit", text: "Legitimer Zweck – geeignet – erforderlich – angemessen." },
  { schema: "meinungsstreit", text: "Nur streiten, wenn es einen Unterschied macht." },
  { schema: "urteil", text: "Urteil = 'denn', Gutachten = 'also'." },
] as const;

export const SCHEMA_IDS = Array.from(new Set(ESELSBRUECKEN.map((e) => e.schema)));

/** Passende Eselsbrücken zu einem Schema; Gutachtenstil als Rückfall. */
export function eselsbrueckenFuer(schema: string): string[] {
  const s = schema.toLowerCase();
  const treffer = ESELSBRUECKEN.filter((e) => s.includes(e.schema.toLowerCase()) || e.schema.toLowerCase().includes(s));
  return (treffer.length ? treffer : ESELSBRUECKEN.filter((e) => e.schema === "gutachtenstil")).map((e) => e.text);
}
