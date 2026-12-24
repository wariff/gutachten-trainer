import { store } from "../db";
import type { QualitaetEintrag } from "../db/typen";
import { alleTexte, befundText, normenPruefen, objektBereinigen, type NormBefund } from "./normen";

export * from "./normen";
export * from "./sprache";

/** Protokolliert eine Beanstandung. Fehler beim Speichern dürfen die Antwort nie verhindern. */
export async function protokollieren(e: QualitaetEintrag) {
  try {
    await store().protokollieren(e);
  } catch (err) {
    console.error("Qualitätsprotokoll:", err);
  }
}

/**
 * Normen-Check mit genau einer Überarbeitung:
 * 1. Antwort prüfen; alles korrekt → fertig.
 * 2. Sonst: Agent überarbeitet mit der Mängelliste (überarbeiten).
 * 3. Bleiben Fehler, werden die betroffenen Sätze entfernt (Sicherheitsnetz).
 */
export async function normenSichern<T>(o: {
  agent: string;
  bezug: string | null;
  antwort: T;
  ueberarbeiten?: (maengel: string) => Promise<T>;
}): Promise<T> {
  const erst = await normenPruefen(alleTexte(o.antwort));
  if (!erst.fehlerhaft.length) return o.antwort;
  let antwort = o.antwort;
  let rest: NormBefund[] = erst.fehlerhaft;
  let korrigiert = false;
  if (o.ueberarbeiten) {
    try {
      antwort = await o.ueberarbeiten(normMaengelText(erst.fehlerhaft));
      korrigiert = true;
      rest = (await normenPruefen(alleTexte(antwort))).fehlerhaft;
    } catch (err) {
      console.error("Überarbeitung nach Normen-Check fehlgeschlagen:", err);
    }
  }
  if (rest.length) antwort = objektBereinigen(antwort, rest);
  await protokollieren({ agent: o.agent, pruefung: "normen", bezug: o.bezug, befunde: erst.fehlerhaft.map(befundText), korrigiert, entfernt: rest.length > 0 });
  return antwort;
}

export const normMaengelText = (b: NormBefund[]) =>
  `NORMEN-CHECK (automatischer Abgleich mit der Gesetzesdatenbank) – diese Zitate sind falsch:\n${b.map((x) => `- ${befundText(x)}`).join("\n")}\nKorrigiere sie (norm_lookup nutzen) oder lass sie weg. Erfinde keine Normen.`;
