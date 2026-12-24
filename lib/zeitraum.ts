import type { Abo } from "./db/typen";

/** Kalendertag in Deutschland, 'YYYY-MM-DD'. */
const tag = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

/** Der n-te eines Monats; hat der Monat weniger Tage, der letzte. */
function tagImMonat(jahr: number, monat: number, n: number): string {
  const letzter = new Date(Date.UTC(jahr, monat + 1, 0)).getUTCDate();
  return new Date(Date.UTC(jahr, monat, Math.min(n, letzter))).toISOString().slice(0, 10);
}

export type Zeitraum = { start: string; ende: string };

/**
 * Laufender Monatszeitraum eines Kontos: beginnt jeden Monat am Tag des Abo-Beginns, ohne eigenes Abo am Tag der
 * Registrierung. `ende` ist der Tag, an dem alles neu startet. `start` dient als Schlüssel in usage_counters.
 */
export function zeitraum(abo: Pick<Abo, "plan" | "anker" | "periodeEnde" | "erstelltAm">, jetzt = new Date()): Zeitraum {
  const beginn = (abo.plan !== "free" && (abo.anker ?? abo.periodeEnde)) || abo.erstelltAm;
  const n = beginn ? Number(tag(new Date(beginn)).slice(8)) : 1;
  const heute = tag(jetzt);
  const [jahr, m] = heute.split("-").map(Number);
  const monat = m - 1;
  const dieser = tagImMonat(jahr, monat, n);
  return heute >= dieser ? { start: dieser, ende: tagImMonat(jahr, monat + 1, n) } : { start: tagImMonat(jahr, monat - 1, n), ende: dieser };
}

/** '2027-01-14' → '14. Januar' */
export const tagText = (t: string) => new Date(`${t}T12:00:00Z`).toLocaleDateString("de-DE", { day: "numeric", month: "long", timeZone: "UTC" });

/** Frühester Beginn, den ein laufender Zeitraum heute haben kann. */
export const aeltesterStart = (jetzt = new Date()) => tag(new Date(jetzt.getTime() - 32 * 864e5));
