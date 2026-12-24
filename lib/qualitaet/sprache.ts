/**
 * Natürliche Sprache: räumt typische KI-Spuren aus Texten, die Studierende lesen (nach den Regeln des
 * Humanizer-Skills): Gedankenstriche, Lob als Auftakt, Mutmacher am Schluss, Fettdruck, Emojis.
 * Reiner Code, kostet keine KI-Aufrufe. Der Inhalt bleibt unverändert.
 */
const LOBWORT = "(?:gut|super|toll|prima|klasse|großartig|hervorragend|ausgezeichnet|perfekt|fantastisch|wunderbar|spannend|stark)(?:e[rs]?)?";
const LOBSACHE = "(?:frage|ansatz|gedanke|punkt|antwort|start|einstieg|beobachtung|arbeit|leistung)";
const VOR = "(?:das (?:ist|war) )?(?:eine? )?(?:(?:sehr|wirklich|richtig|ganz) )?";
/** Nur ganze Sätze: „Guter Ansatz, aber …“ und ein schlichtes „Gut.“ bleiben stehen. */
const AUFTAKT = new RegExp(`^(?:${VOR}${LOBWORT}(?: ${LOBSACHE}| gemacht)?!|${VOR}${LOBWORT} ${LOBSACHE}\\.)\\s+(?=\\S)`, "i");
const SCHLUSS = /(?<=[.!?…“]\s*)\s(?:weiter so|viel erfolg|viel spaß|nur mut|bleib dran|du schaffst das|du bist auf (?:einem|dem) (?:sehr )?(?:guten|richtigen) weg)[^.!?]{0,30}[.!]\s*$/i;

const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function ohneGedankenstriche(t: string) {
  return t
    .replace(/(\d\.?)\s?[–—]\s?(?=\d)/g, "$1 bis ")
    .replace(/\b([IVX]+)\s?[–—]\s?(?=[IVX]+\b)/g, "$1 bis ")
    .replace(/(\p{L})\s(?:-{1,2})\s(?=[\p{L}„])/gu, "$1 – ")
    // Einschub zwischen zwei Strichen und Ketten („Obersatz – Definition – Subsumtion“)
    .replace(/\s[–—]\s([^–—.!?\n]{1,80}?)(?=\s[–—]\s)/g, ", $1")
    // Kurzer Auftakt vor einer Frage: „Fast – woran erkennst du …?“
    .replace(/(^|[.!?]\s+|\n)((?:[^\s–—.!?]+ ){0,2}[^\s–—.!?]+)\s[–—]\s([^–—.!?\n]+\?)/gu, (_, vor, kopf, frage) => `${vor}${kopf}. ${gross(frage)}`)
    .replace(/\s?→\s?/g, ", ")
    .replace(/,?\s[–—]\s/g, ", ")
    .replace(/[–—]/g, "-");
}

export function natuerlich(text: string): string {
  const t = ohneGedankenstriche(
    text
      .replace(/\*\*([^*\n]+)\*\*/g, "$1")
      .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "")
      .replace(/"([^"\n]{1,300})"/g, "„$1“"),
  )
    .replace(/[^\S\n]{2,}/g, " ")
    .trim();
  const ohneLob = t.replace(AUFTAKT, "");
  return (ohneLob === t ? t : gross(ohneLob)).replace(SCHLUSS, "").trim();
}

/** Wendet `natuerlich` auf alle Texte eines Objekts an (z. B. eine strukturierte KI-Antwort). */
export function natuerlichAlle<T>(wert: T): T {
  if (typeof wert === "string") return natuerlich(wert) as T;
  if (Array.isArray(wert)) return wert.map(natuerlichAlle) as T;
  if (wert && typeof wert === "object") return Object.fromEntries(Object.entries(wert).map(([k, v]) => [k, natuerlichAlle(v)])) as T;
  return wert;
}
