import { createHmac, randomBytes } from "node:crypto";
import { store } from "./db";
import { env } from "./env";

/**
 * Besucherzähler ohne Cookies und ohne Speicherung von IP-Adressen.
 * Pro Tag wird aus IP + Browserkennung eine verschlüsselte Tageskennung gebildet, nur um
 * Mehrfachaufrufe zu erkennen. Kennungen früherer Tage werden beim nächsten Aufruf gelöscht.
 */
export const TAGE = 30;
const zufall = randomBytes(32).toString("hex");
const geheimnis = () => process.env.ANALYSE_SECRET || env.supabaseService() || zufall;

export const tagIn = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
export const tagMinus = (tag: string, n: number) => new Date(Date.parse(`${tag}T00:00:00Z`) - n * 86400000).toISOString().slice(0, 10);

const BEREICHE = new Set(["neu", "faelle", "profil", "leitfaden", "blog", "preise", "campus", "training", "rep", "fall", "anmelden", "einstellungen", "ueber", "impressum", "datenschutz", "agb"]);

/** Nur bekannte Bereiche; Unterseiten (z. B. eigene Fälle mit ID) werden zum Bereich zusammengefasst. */
export function bereich(pfad: unknown): string | null {
  if (typeof pfad !== "string" || !pfad.startsWith("/")) return null;
  const erster = pfad.split(/[?#]/)[0].split("/")[1];
  if (!erster) return "/";
  return BEREICHE.has(erster) ? `/${erster}` : null;
}

export const istBot = (ua: string) => !ua || /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|axios|node/i.test(ua);

export const kennung = (tag: string, ip: string, ua: string) => createHmac("sha256", geheimnis()).update(`besucher|${tag}|${ip}|${ua}`).digest("hex").slice(0, 32);

export async function zaehlen(pfad: string, ip: string, ua: string, jetzt = new Date()) {
  const tag = tagIn(jetzt);
  await store().besuchZaehlen(tag, kennung(tag, ip, ua), pfad);
}

/** Nur Summen: Besucher und Aufrufe je Tag (lückenlos, ältester zuerst) sowie Bereiche der letzten 7 Tage. */
export async function uebersicht(jetzt = new Date()) {
  const heute = tagIn(jetzt);
  const { tage, seiten } = await store().besuche(tagMinus(heute, TAGE - 1), tagMinus(heute, 6));
  const je = new Map(tage.map((t) => [t.tag, t]));
  return {
    tage: Array.from({ length: TAGE }, (_, i) => {
      const tag = tagMinus(heute, TAGE - 1 - i);
      return je.get(tag) ?? { tag, besucher: 0, aufrufe: 0 };
    }),
    seiten: seiten.sort((a, b) => b.aufrufe - a.aufrufe).slice(0, 8),
  };
}
