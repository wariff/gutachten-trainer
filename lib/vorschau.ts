import type { Korrektur, Randbemerkung } from "./korrektur";
import type { Plan } from "./plaene";

/** Wie viele Anmerkungen Free vollständig sieht. Der Rest wird nur gezählt (Vorschau aufs Abo). */
export const FREE_ANMERKUNGEN = 3;

export type Vorschau = NonNullable<Korrektur["vorschau"]>;

export const istFree = (plan: Plan) => plan === "free";

const GEWICHT: Record<Randbemerkung["schwere"], number> = { gravierend: 3, mittel: 2, gering: 1, positiv: 0 };

/**
 * Free-Fassung einer Korrektur: Punkte, Votum und Stärken bleiben, dazu die schwersten
 * Randbemerkungen. Der Rest wird serverseitig entfernt (nicht nur im Browser versteckt).
 */
export function kurzKorrektur(k: Korrektur): Korrektur & { vorschau: Vorschau } {
  const fehler = k.randbemerkungen.filter((r) => r.schwere !== "positiv" && !r.vertretbar);
  const schwere = { gravierend: 0, mittel: 0, gering: 0 };
  for (const r of fehler) schwere[r.schwere as keyof typeof schwere]++;
  const sichtbar = new Set([...fehler].sort((a, b) => GEWICHT[b.schwere] - GEWICHT[a.schwere] || a.zeile - b.zeile).slice(0, FREE_ANMERKUNGEN));
  const randbemerkungen = k.randbemerkungen.filter((r) => sichtbar.has(r) || r.schwere === "positiv");
  const uebersehen = k.uebersehen.slice(0, 1);
  const versteckt = fehler.length - sichtbar.size + (k.uebersehen.length - uebersehen.length) + Math.max(0, k.empfehlungen.length - 1);
  return { ...k, randbemerkungen, uebersehen, empfehlungen: k.empfehlungen.slice(0, 1), vorschau: { versteckt, schwere } };
}

/** Free-Fassung des Abgabe-Ergebnisses (Diagnose + Tutor). */
export function kurzErgebnis<E extends { korrektur: Korrektur; fehler: { schwere: string }[]; tutor: { hinweise: unknown[] } }>(e: E) {
  const gw = (s: string) => GEWICHT[s as Randbemerkung["schwere"]] ?? 0;
  const k = kurzKorrektur(e.korrektur);
  const fehler = [...e.fehler].sort((a, b) => gw(b.schwere) - gw(a.schwere)).slice(0, FREE_ANMERKUNGEN);
  const versteckt = k.vorschau.versteckt + (e.fehler.length - fehler.length) + e.tutor.hinweise.length;
  return { ...e, fehler, tutor: { ...e.tutor, hinweise: [] }, korrektur: { ...k, vorschau: { ...k.vorschau, versteckt } }, vollversion: false as const };
}
