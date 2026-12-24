import type { Fehlerkategorie } from "../korrektur";

export type Schwere = "gravierend" | "mittel" | "gering";

export type Fehler = {
  id: string;
  kat: Fehlerkategorie;
  schwere: Schwere;
  erkennung: string;
  rand: string;
};

/** Typische Fehler mit Standard-Randbemerkung. Grundlage: Korrekturleitfäden (eigene Formulierung). */
export const FEHLER: readonly Fehler[] = [
  { id: "urteilsstil_an_schwerpunkt", kat: "urteilsstil", schwere: "gravierend",
    erkennung: "Ergebnis vor Begründung an problematischer Stelle; 'da…, liegt vor'",
    rand: "Gutachtenstil! Hier liegt ein Problem: erst Obersatz, dann Definition und Subsumtion." },
  { id: "obersatz_unvollstaendig", kat: "obersatz", schwere: "mittel",
    erkennung: "Obersatz ohne Anspruchsinhalt/Höhe/Norm bzw. ohne Tathandlung/Variante",
    rand: "Obersatz ungenau: Wer will was von wem woraus? Bzw.: Welche Handlung, welche Variante?" },
  { id: "norm_fehlt", kat: "materiell", schwere: "mittel",
    erkennung: "Rechtsaussage ohne Normzitat (z. B. Klageart ohne § 88 VwGO)",
    rand: "Vorschrift? Jede Rechtsbehauptung braucht eine Norm (mit Absatz/Satz)." },
  { id: "definition_fehlt", kat: "definition", schwere: "mittel",
    erkennung: "Problematisches Merkmal ohne Definition",
    rand: "Definition? Erst abstrakt definieren, dann den Sachverhalt darunter fassen." },
  { id: "subsumtion_fehlt", kat: "subsumtion", schwere: "gravierend",
    erkennung: "Definition + Ergebnis ohne Sachverhaltsbezug",
    rand: "Subsumtion? Welche Tatsache aus dem Sachverhalt erfüllt das Merkmal?" },
  { id: "evidenzbehauptung", kat: "sprache", schwere: "mittel",
    erkennung: "'offensichtlich', 'zweifellos', 'unproblematisch' an Problemstellen",
    rand: "Evidenzbehauptung, bitte streichen. Besonders schwer, wenn hier ein Problem übersehen wurde." },
  { id: "lehrbuch_an_unproblematischem", kat: "schwerpunkt", schwere: "mittel",
    erkennung: "Breite Prüfung von Selbstverständlichkeiten (z. B. Kausalität bei klarem Fall)",
    rand: "Schwerpunktsetzung: Unproblematisches im Feststellungsstil in einem Satz." },
  { id: "problem_uebersehen", kat: "schwerpunkt", schwere: "gravierend",
    erkennung: "Sachverhaltsangabe ohne Verwertung; Schwerpunkt fehlt",
    rand: "Hier liegt das Problem! Der Sachverhalt liefert Argumente, die du verwerten kannst." },
  { id: "meinungsstreit_falsch", kat: "aufbau", schwere: "mittel",
    erkennung: "Ansichten abwechselnd, 'h.M./Rspr.' als Argument, Streit trotz gleicher Ergebnisse entschieden",
    rand: "Meinungsstreit: Ansichten darstellen, nur bei unterschiedlichen Ergebnissen entscheiden, und zwar mit Argumenten statt mit Autorität." },
  { id: "ich_form", kat: "sprache", schwere: "gering",
    erkennung: "'ich folge', 'meiner Meinung nach'", rand: "Keine erste Person im Gutachten." },
  { id: "abkuerzungen", kat: "sprache", schwere: "gering",
    erkennung: "SE, VSzD, TB, RW ohne Einführung", rand: "Abkürzungen vermeiden bzw. einmal ausschreiben." },
  { id: "floskel_zu_pruefen", kat: "sprache", schwere: "gering",
    erkennung: "'Zu prüfen ist, ob…', 'Fraglich ist, ob…' als Standardeinstieg",
    rand: "Formulierung: direkt 'Es müsste ein Verwaltungsakt vorliegen.'" },
  { id: "ueberfluessiger_obersatz", kat: "aufbau", schwere: "gering",
    erkennung: "'Der objektive Tatbestand müsste erfüllt sein.' nach gleichlautender Überschrift",
    rand: "Überflüssig. Beginne direkt mit dem ersten Merkmal." },
  { id: "tatentschluss_leer", kat: "aufbau", schwere: "mittel",
    erkennung: "Versuch: 'wusste und wollte' ohne Merkmale",
    rand: "Im Tatentschluss alle objektiven Merkmale aus Tätersicht prüfen." },
  { id: "ergebnis_widerspruch", kat: "ergebnis", schwere: "gravierend",
    erkennung: "Zwischenergebnis passt nicht zur Subsumtion / Gesamtergebnis fehlt",
    rand: "Das Ergebnis folgt nicht aus der Prüfung. Fallfrage beantworten." },
  { id: "aufbau_reihenfolge", kat: "aufbau", schwere: "mittel",
    erkennung: "Anspruchsgrundlagen ungeordnet / Zulässigkeit nach Begründetheit",
    rand: "Aufbau: Reihenfolge der Anspruchsgrundlagen bzw. Zulässigkeit vor Begründetheit." },
  { id: "fallfrage_verfehlt", kat: "materiell", schwere: "gravierend",
    erkennung: "Prüfung von Nichtgefragtem", rand: "Fallfrage beachten: nur prüfen, wonach gefragt ist." },
];

export const FEHLER_IDS = FEHLER.map((f) => f.id);
export const findeFehler = (id?: string) => FEHLER.find((f) => f.id === id);
