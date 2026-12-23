/** Formulierungsgerüste mit [Platzhaltern] – nur Muster, nie als fertige Lösung ausgeben. */
export const BAUSTEINE = {
  zivil: {
    obersatz: "[A] könnte gegen [B] einen Anspruch auf [Inhalt/Höhe] aus [Norm] haben.",
    voraussetzung: "Dazu müsste [Merkmal] vorliegen.",
    definition: "[Merkmal] ist/liegt vor, wenn …",
    zwischenergebnis: "Mithin liegt [Merkmal] vor.",
    anspruchsstufen: ["Anspruch entstanden", "Anspruch untergegangen", "Anspruch durchsetzbar"],
  },
  straf: {
    obersatz: "[T] könnte sich wegen [Delikt] gemäß [Norm] strafbar gemacht haben, indem er [Handlung].",
    gefaehrlicheKV: "… gemäß §§ 223 I, 224 I Nr. [x] StGB – Variante so genau wie möglich benennen.",
  },
  oeffentlich: {
    obersatz: "Die Klage hat Erfolg, soweit sie zulässig und begründet ist.",
    begruendetAnfechtung:
      "Die Anfechtungsklage ist begründet, soweit der VA rechtswidrig und der Kläger dadurch in seinen Rechten verletzt ist (§ 113 I 1 VwGO).",
    grundrecht:
      "Das Grundrecht aus [Art.] ist verletzt, wenn in seinen Schutzbereich eingegriffen wurde und der Eingriff verfassungsrechtlich nicht gerechtfertigt ist.",
  },
  meinungsstreit: [
    "Problem benennen, Bezug zum Sachverhalt herstellen",
    "Eine Ansicht … – danach läge [Ergebnis] vor.",
    "Eine andere Ansicht … – danach läge [Ergebnis] nicht vor.",
    "Kommen die Ansichten zu unterschiedlichen Ergebnissen, ist der Streit zu entscheiden.",
    "Gegen die erste Ansicht spricht … Für die zweite spricht … Daher ist der zweiten Ansicht zu folgen.",
  ],
  feststellungsstil: "Indem A das Bein des B verletzte, hat er dessen Körper rechtswidrig und schuldhaft verletzt.",
  abstufungen: ["ansatzweise", "streckenweise", "weitgehend", "überwiegend", "gänzlich"],
  wertneutral: ["zutreffend", "richtig", "gelingt", "erfreulich"],
  urteilsstil: {
    regel: "Ergebnis zuerst, dann Begründung ('denn'); keine 'fraglich ist', kein 'somit'-Schlusssatz.",
    fehler: [
      "Rückfall in Gutachtenstil",
      "Kosten 'des Verfahrens' statt 'des Rechtsstreits'",
      "Streitiges/Unstreitiges im Tatbestand nicht getrennt",
      "nicht alle Anspruchsgrundlagen geprüft",
      "Alternativansprüche aus Gegnervortrag übersehen",
    ],
  },
} as const;

export type Rechtsgebiet = "zivil" | "straf" | "oeffentlich";

/** Editor-Bausteine (Kurzform für die Werkzeugleiste). Bewusst ohne „Fraglich ist“. */
export const EDITOR_BAUSTEINE: Record<Rechtsgebiet, { label: string; text: string; tipp: string }[]> = {
  zivil: [
    { label: "Obersatz", text: BAUSTEINE.zivil.obersatz, tipp: "Wer will was von wem woraus?" },
    { label: "Voraussetzung", text: BAUSTEINE.zivil.voraussetzung, tipp: "Merkmal ankündigen" },
    { label: "Definition", text: BAUSTEINE.zivil.definition, tipp: "Abstrakt definieren" },
    { label: "Ergebnis", text: BAUSTEINE.zivil.zwischenergebnis, tipp: "Zwischenergebnis im Indikativ" },
  ],
  straf: [
    { label: "Obersatz", text: BAUSTEINE.straf.obersatz, tipp: "Delikt, Norm, Handlung" },
    { label: "Voraussetzung", text: "Dazu müsste [T] [Merkmal] verwirklicht haben.", tipp: "Merkmal ankündigen" },
    { label: "Definition", text: "[Merkmal] ist …", tipp: "Abstrakt definieren" },
    { label: "Ergebnis", text: "Mithin hat [T] [Merkmal] verwirklicht.", tipp: "Zwischenergebnis" },
  ],
  oeffentlich: [
    { label: "Obersatz", text: BAUSTEINE.oeffentlich.obersatz, tipp: "Zulässigkeit + Begründetheit" },
    { label: "Grundrecht", text: BAUSTEINE.oeffentlich.grundrecht, tipp: "Schutzbereich – Eingriff – Rechtfertigung" },
    { label: "Definition", text: "[Merkmal] ist …", tipp: "Abstrakt definieren" },
    { label: "Ergebnis", text: "Mithin ist [Merkmal] gegeben.", tipp: "Zwischenergebnis" },
  ],
};

export function rechtsgebietVon(text: string): Rechtsgebiet {
  const t = text.toLowerCase();
  if (t.includes("straf")) return "straf";
  if (t.includes("öffentlich") || t.includes("oeffentlich") || t.includes("verwaltung") || t.includes("grundrecht")) return "oeffentlich";
  return "zivil";
}
