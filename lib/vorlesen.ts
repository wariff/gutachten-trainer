/** Aufbereitung für die Sprachausgabe: Abkürzungen ausschreiben, in ganze Sätze teilen, brauchbare Stimmen finden. */

const ERSETZEN: [RegExp, string][] = [
  [/§§\s*/g, "Paragrafen "],
  [/§\s*/g, "Paragraf "],
  [/\bi\.\s?V\.\s?m\./g, "in Verbindung mit"],
  [/\bz\.\s?B\./g, "zum Beispiel"],
  [/\bd\.\s?h\./g, "das heißt"],
  [/\bu\.\s?a\./g, "unter anderem"],
  [/\bAbs\.\s?(?=\d)/g, "Absatz "],
  [/\bArt\.\s?(?=\d)/g, "Artikel "],
  [/\bNr\.\s?(?=\d)/g, "Nummer "],
  [/\bAlt\.\s?(?=\d)/g, "Alternative "],
  [/\bVar\.\s?(?=\d)/g, "Variante "],
  [/\bS\.\s?(?=\d)/g, "Satz "],
  [/\bca\./g, "circa"],
  [/\bbzw\./g, "beziehungsweise"],
  [/\bggf\./g, "gegebenenfalls"],
  [/\bDr\./g, "Doktor"],
  [/\bProf\./g, "Professor"],
  [/\bStr\.(?=\s?\d)/g, "Straße"],
  [/(\d)\.(?=\d{3}\b)/g, "$1"], // 3.000 → 3000
];
const MONAT = /^(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\b/;

/** Kurze Stücke laufen auf iOS zuverlässiger als ein langer Block. Getrennt wird nur an echten Satzenden. */
export function sprechSaetze(text: string): string[] {
  const t = ERSETZEN.reduce((s, [a, b]) => s.replace(a, b), text.replace(/\s+/g, " ").trim());
  const teile: string[] = [];
  for (const stueck of t.split(/(?<=[.!?…]["“”«»‘’)]?) (?=["„»‚(]?[A-ZÄÖÜ0-9])/)) {
    const davor = teile[teile.length - 1];
    if (davor && /\b\d{1,2}\.$/.test(davor) && MONAT.test(stueck)) teile[teile.length - 1] = `${davor} ${stueck}`;
    else if (stueck) teile.push(stueck);
  }
  return teile;
}

type Stimme = Pick<SpeechSynthesisVoice, "name" | "lang" | "localService">;
/** Spaß- und Roboterstimmen, die Apple und eSpeak auch auf Deutsch mitliefern. */
const UNBRAUCHBAR = /^(eddy|flo|grandma|grandpa|oma|opa|reed|rocko|sandy|shelley)\b|espeak/i;

function punkte(v: Stimme): number {
  const n = v.name.toLowerCase();
  let p = 0;
  if (/natural|neural/.test(n)) p += 6;
  if (/premium/.test(n)) p += 5.5;
  if (/enhanced|erweitert|siri/.test(n)) p += 5;
  if (/google|online/.test(n)) p += 3;
  if (/compact|kompakt/.test(n)) p -= 1;
  if (v.lang.replace("_", "-") === "de-DE") p += 1;
  return p;
}

/** Deutsche Stimmen des Geräts, beste zuerst. */
export function deutscheStimmen<T extends Stimme>(alle: T[]): T[] {
  const deutsch = alle.filter((v) => /^de\b/i.test((v.lang ?? "").replace("_", "-")));
  const gut = deutsch.filter((v) => !UNBRAUCHBAR.test(v.name));
  return (gut.length ? gut : deutsch).sort((a, b) => punkte(b) - punkte(a));
}

/** „Microsoft Katja Online (Natural) - German (Germany)“ → „Katja“ */
export const stimmName = (name: string) =>
  name.replace(/^(Microsoft|Google|Apple)\s+/i, "").replace(/\s+(Online|Desktop)\b.*$/i, "").replace(/\s+-\s+.*$/, "").replace(/^deutsch$/i, "Google Deutsch").trim();
