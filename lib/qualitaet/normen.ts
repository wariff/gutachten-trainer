import { store } from "../db";

/**
 * Normen-Check: findet Normzitate in KI-Texten und gleicht sie mit der Gesetzesdatenbank ab.
 * Kostet keine KI-Aufrufe. Gesetze, die (noch) nicht in der Datenbank sind, gelten als „nicht prüfbar“,
 * nicht als falsch.
 */

/** Gesetze in der Datenbank und wie dort zitiert wird. */
const GEPRUEFT: Record<string, "§" | "Art."> = { BGB: "§", STGB: "§", GG: "Art." };
const DB_NAME: Record<string, string> = { BGB: "BGB", STGB: "StGB", GG: "GG" };
/** Weitere bekannte Gesetze (Zitat wird erkannt, aber nicht gegen die Datenbank geprüft). */
const BEKANNT = new Set([
  "HGB", "ZPO", "STPO", "VWVFG", "VWGO", "VERSG", "GVG", "AO", "BAUGB", "BIMSCHG", "GASTG", "GEWO", "POLG", "PSYCHKG",
  "SOG", "ASOG", "OWIG", "JGG", "STVG", "STVO", "AGG", "BDSG", "DSGVO", "EGBGB", "ProdHaftG".toUpperCase(), "WEG", "UWG",
  "URHG", "INSO", "GMBHG", "AKTG", "ARBGG", "KSCHG", "TZBFG", "BETRVG", "SGB", "BVERFGG", "VWVG", "VWZG", "AEUV", "EUV", "EMRK",
  "GRCH", "LVWVFG", "BAYVWVFG", "GO", "GEMO", "KV", "LBO", "BAUO", "BAYBO", "BAUONRW", "PAG", "POLG NRW", "VWKOSTG", "PASSG",
]);

export type Zitat = { roh: string; art: "§" | "Art."; nummer: string; gesetz: string };
export type NormBefund = { zitat: Zitat; grund: "gibt_es_nicht" | "falsche_zitierweise" };
export type NormPruefung = { geprueft: Zitat[]; fehlerhaft: NormBefund[]; nichtPruefbar: Zitat[] };

const GESETZ = /^(?:[A-ZÄÖÜ][A-Za-zÄÖÜäöü]*[A-ZÄÖÜ]|GG|BGB|StGB|StPO|ZPO|HGB|SGB(?:\s?[IVX]+)?)$/;
const ZITAT = /(§§?|Art\.)\s*(\d+\s?[a-z]?)\b((?:(?!Art\.|§)[^\n]){0,60}?)\s(BGB|StGB|GG|StPO|ZPO|HGB|VwVfG|VwGO|VersG|[A-ZÄÖÜ][A-Za-zÄÖÜäöü]{0,12}[A-ZÄÖÜ][A-Za-z]{0,4})\b/g;

const nummerNorm = (n: string) => n.replace(/\s+/g, "").toLowerCase();

/** Alle Normzitate in einem Text (bei „§§ 280 I, 281 BGB“ beide Paragraphen). */
export function zitateFinden(text: string): Zitat[] {
  const out: Zitat[] = [];
  for (const m of text.matchAll(ZITAT)) {
    const [roh, artRoh, nr, mitte, gesetzRoh] = m;
    if (!GESETZ.test(gesetzRoh) && !BEKANNT.has(gesetzRoh.toUpperCase())) continue;
    // Satzende dazwischen → kein zusammenhängendes Zitat („Abs. 1“, „S. 2“ sind kein Satzende).
    if (/[;:!?]\s/.test(mitte) || /\.\s+[A-ZÄÖÜ][a-zäöü]{2,}/.test(mitte)) continue;
    const art = artRoh.startsWith("Art") ? "Art." : "§";
    const gesetz = gesetzRoh;
    out.push({ roh: roh.trim(), art, nummer: nummerNorm(nr), gesetz });
    if (artRoh === "§§") {
      for (const w of mitte.matchAll(/,\s*(\d+[a-z]?)(?=[\s,]|$)/g)) out.push({ roh: roh.trim(), art, nummer: nummerNorm(w[1]), gesetz });
    }
  }
  return out;
}

const cache = new Map<string, boolean>();

async function existiert(gesetz: string, art: "§" | "Art.", nummer: string): Promise<boolean> {
  const schluessel = `${gesetz}|${nummer}`;
  if (cache.has(schluessel)) return cache.get(schluessel)!;
  const paragraph = art === "Art." ? `Art. ${nummer}` : nummer;
  const treffer = await store().normen(gesetz, paragraph);
  const ok = treffer.length > 0 && !treffer.every((t) => /^\s*\(?weggefallen\)?\s*$/i.test(t.text));
  cache.set(schluessel, ok);
  return ok;
}

/** Prüft alle Zitate eines Texts. Fehler bei der Datenbankabfrage → „nicht prüfbar“ statt falsch. */
export async function normenPruefen(text: string): Promise<NormPruefung> {
  const ergebnis: NormPruefung = { geprueft: [], fehlerhaft: [], nichtPruefbar: [] };
  const gesehen = new Set<string>();
  for (const z of zitateFinden(text)) {
    const id = `${z.art}${z.nummer}${z.gesetz.toUpperCase()}`;
    if (gesehen.has(id)) continue;
    gesehen.add(id);
    const soll = GEPRUEFT[z.gesetz.toUpperCase()];
    if (!soll) {
      ergebnis.nichtPruefbar.push(z);
      continue;
    }
    if (soll !== z.art) {
      ergebnis.fehlerhaft.push({ zitat: z, grund: "falsche_zitierweise" });
      continue;
    }
    try {
      if (await existiert(DB_NAME[z.gesetz.toUpperCase()], z.art, z.nummer)) ergebnis.geprueft.push(z);
      else ergebnis.fehlerhaft.push({ zitat: z, grund: "gibt_es_nicht" });
    } catch {
      ergebnis.nichtPruefbar.push(z);
    }
  }
  return ergebnis;
}

export const befundText = (b: NormBefund) =>
  b.grund === "falsche_zitierweise"
    ? `„${b.zitat.roh}“: ${b.zitat.gesetz} wird mit ${GEPRUEFT[b.zitat.gesetz.toUpperCase()]} zitiert, nicht mit ${b.zitat.art}`
    : `„${b.zitat.roh}“: ${b.zitat.art} ${b.zitat.nummer} ${b.zitat.gesetz} gibt es nicht (oder er ist weggefallen)`;

/** Entfernt aus einem Text alle Sätze, die eines der fehlerhaften Zitate enthalten (letztes Sicherheitsnetz). */
export function saetzeOhne(text: string, fehlerhaft: NormBefund[]): string {
  if (!fehlerhaft.length) return text;
  const schlecht = (satz: string) => zitateFinden(satz).some((z) => fehlerhaft.some((b) => b.zitat.art === z.art && b.zitat.nummer === z.nummer && b.zitat.gesetz.toUpperCase() === z.gesetz.toUpperCase()));
  const teile = text.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)\s*/g) ?? [text];
  // Abkürzungen wie „Abs.“, „Art.“, „S.“ zerreißen Sätze: Teile wieder zusammenfügen, bis ein echtes Satzende kommt.
  const saetze: string[] = [];
  let puffer = "";
  for (const t of teile) {
    puffer += t;
    if (/(?:\b(?:Abs|Art|Nr|S|Var|Alt|lit|ff|f|bzw|vgl|z\.\s?B|u\.\s?a|h\.\s?M|a\.\s?A|str)\.\s*)$/i.test(puffer.trimEnd() + " ")) continue;
    saetze.push(puffer);
    puffer = "";
  }
  if (puffer) saetze.push(puffer);
  return saetze.filter((s) => !schlecht(s)).join("").trim();
}

/** Wendet saetzeOhne auf alle Texte eines Objekts an (z. B. eine strukturierte KI-Antwort). */
export function objektBereinigen<T>(wert: T, fehlerhaft: NormBefund[]): T {
  if (!fehlerhaft.length) return wert;
  if (typeof wert === "string") return saetzeOhne(wert, fehlerhaft) as T;
  if (Array.isArray(wert)) return wert.map((v) => objektBereinigen(v, fehlerhaft)) as T;
  if (wert && typeof wert === "object") return Object.fromEntries(Object.entries(wert).map(([k, v]) => [k, objektBereinigen(v, fehlerhaft)])) as T;
  return wert;
}

/** Alle Texte eines Objekts für die Prüfung zusammenfassen. */
export const alleTexte = (wert: unknown): string =>
  typeof wert === "string" ? wert : Array.isArray(wert) ? wert.map(alleTexte).join("\n") : wert && typeof wert === "object" ? Object.values(wert).map(alleTexte).join("\n") : "";
