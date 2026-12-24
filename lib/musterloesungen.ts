import type { LoeserAusgabe } from "./agenten/schemas";

/**
 * Liest die redaktionell geschriebenen Musterlösungen aus inhalte/musterloesungen/*.txt.
 *
 * @@ fall-id
 * G: Gesamtergebnis
 * # Gliederung | Titel | Schwerpunkt (h/m/g) | Konzepte
 * O: Obersatz   D: Definition (optional)   S: Subsumtion   E: Ergebnis   (je eine Zeile)
 *
 * Die Normen eines Punkts ergeben sich aus den Zitaten in seinem Text.
 */
const GESETZE = "BGB|StGB|GG|VwVfG|VwGO|GewO|VersG|StVO";
const TEIL = String.raw`(?:\d+[a-z]?|Abs\.|S\.|Nr\.|Alt\.|Var\.|Hs\.|Buchst\.|Art\.|a|ff\.|bis|und|in Verbindung mit|,)`;
const NORM = new RegExp(String.raw`(?:§§?|Art\.) \d+[a-z]?(?:,? ${TEIL})*,? ?(?:${GESETZE})\b(?: analog)?`, "g");
const SCHWERPUNKT = { h: "hoch", m: "mittel", g: "gering" } as const;

export const normenAus = (text: string) => [...new Set(text.match(NORM) ?? [])];

export function musterloesungenLesen(quelle: string): Map<string, LoeserAusgabe> {
  const alle = new Map<string, LoeserAusgabe>();
  let fall: LoeserAusgabe | null = null;
  let punkt: LoeserAusgabe["pruefungspunkte"][number] | null = null;
  quelle.split("\n").forEach((roh, i) => {
    const zeile = roh.trim();
    const falsch = (grund: string) => new Error(`Zeile ${i + 1}: ${grund}: ${zeile.slice(0, 60)}`);
    if (!zeile) return;
    if (zeile.startsWith("@@ ")) {
      const id = zeile.slice(3);
      if (alle.has(id)) throw falsch("Fall doppelt");
      alle.set(id, (fall = { gesamtergebnis: "", pruefungspunkte: [] }));
      punkt = null;
    } else if (zeile.startsWith("# ") && fall) {
      const [gliederung, titel, s, konzepte] = zeile.slice(2).split(" | ");
      if (!konzepte || !(s in SCHWERPUNKT)) throw falsch("Kopfzeile unvollständig");
      punkt = { gliederung, titel, obersatz: "", definition: null, subsumtion: "", ergebnis: "", normen: [], schwerpunkt: SCHWERPUNKT[s as "h"], konzepte: konzepte.split(",") };
      fall.pruefungspunkte.push(punkt);
    } else {
      const text = zeile.slice(3);
      const art = zeile.slice(0, 3);
      if (art === "G: " && fall && !punkt) fall.gesamtergebnis = text;
      else if (art === "O: " && punkt) punkt.obersatz = text;
      else if (art === "D: " && punkt) punkt.definition = text;
      else if (art === "S: " && punkt) punkt.subsumtion = text;
      else if (art === "E: " && punkt) punkt.ergebnis = text;
      else throw falsch("Unbekannte Zeile");
      if (punkt) punkt.normen = normenAus([punkt.titel, punkt.obersatz, punkt.definition, punkt.subsumtion, punkt.ergebnis].filter(Boolean).join("\n"));
    }
  });
  return alle;
}
