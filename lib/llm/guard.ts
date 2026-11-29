/** Schutzfilter: verhindert, dass das Tool ausformulierte Gutachten ausgibt. */

const MAX_FLIESSTEXT_WOERTER = 60;

export const woerter = (t: string) => t.trim().split(/\s+/).filter(Boolean);

/** Längste zusammenhängende Wortfolge in irgendeinem String-Feld (Zeilenumbruch trennt). */
export function laengsterFliesstext(wert: unknown): number {
  if (typeof wert === "string") return Math.max(0, ...wert.split(/\n+/).map((z) => woerter(z).length));
  if (Array.isArray(wert)) return Math.max(0, ...wert.map(laengsterFliesstext));
  if (wert && typeof wert === "object") return Math.max(0, ...Object.values(wert).map(laengsterFliesstext));
  return 0;
}

export class GuardFehler extends Error {}

export function pruefeKeinGutachten(wert: unknown, limit = MAX_FLIESSTEXT_WOERTER) {
  const n = laengsterFliesstext(wert);
  if (n > limit) throw new GuardFehler(`Antwort verworfen: ${n} zusammenhängende Wörter (max. ${limit}).`);
}

export function kuerzeAufWoerter(text: string, max: number) {
  const w = woerter(text);
  return w.length <= max ? text.trim() : `${w.slice(0, max).join(" ")} …`;
}

/** Nutzertext sicher in ein XML-Tag einbetten (schließende Tags entschärfen). */
export function alsDaten(tag: string, text: string) {
  return `<${tag}>\n${text.replace(/<\/?([a-z_]+)>/gi, "‹$1›")}\n</${tag}>`;
}
