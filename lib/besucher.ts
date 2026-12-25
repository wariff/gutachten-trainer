import { createHmac, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { store } from "./db";
import { env } from "./env";
import { ipAus } from "./ratelimit";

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

const BEREICHE = new Set(["neu", "faelle", "profil", "leitfaden", "blog", "preise", "campus", "training", "rep", "fall", "anmelden", "registrieren", "warteliste", "einstellungen", "ueber", "impressum", "datenschutz", "agb"]);

/** Nur bekannte Bereiche; Unterseiten (z. B. eigene Fälle mit ID) werden zum Bereich zusammengefasst. */
export function bereich(pfad: unknown): string | null {
  if (typeof pfad !== "string" || !pfad.startsWith("/")) return null;
  const erster = pfad.split(/[?#]/)[0].split("/")[1];
  if (!erster) return "/";
  return BEREICHE.has(erster) ? `/${erster}` : null;
}

export const istBot = (ua: string) => !ua || /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|axios|node/i.test(ua);

export const kennung = (tag: string, ip: string, ua: string) => createHmac("sha256", geheimnis()).update(`besucher|${tag}|${ip}|${ua}`).digest("hex").slice(0, 32);

/** Feste Liste, damit niemand über die Adresse beliebige Einträge erzeugt. Kürzel gelten für ?utm_source=… */
const QUELLEN: [string, RegExp, RegExp][] = [
  // Bezahlte Anzeigen: nur über den eigenen Link erkennbar, deshalb nie über die verweisende Seite.
  ["TikTok-Anzeige", /^(tiktok|tt)[-_]ads?$/, /^$/],
  ["Instagram-Anzeige", /^(instagram|ig)[-_]ads?$/, /^$/],
  ["Facebook-Anzeige", /^(facebook|fb|meta)[-_]ads?$/, /^$/],
  ["TikTok", /^(tiktok|tt)$/, /(^|\.)tiktok\.com$/],
  ["Instagram", /^(instagram|ig)$/, /(^|\.)instagram\.com$/],
  ["Facebook", /^(facebook|fb)$/, /(^|\.)facebook\.com$/],
  ["YouTube", /^(youtube|yt)$/, /(^|\.)(youtube\.com|youtu\.be)$/],
  ["Reddit", /^reddit$/, /(^|\.)(reddit\.com|redd\.it)$|^com\.reddit\./],
  ["WhatsApp", /^(whatsapp|wa)$/, /(^|\.)whatsapp\.com$|^com\.whatsapp/],
  ["Newsletter", /^newsletter$/, /^$/],
  ["E-Mail", /^(mail|email)$/, /^mail\.|^outlook\.|^com\.google\.android\.gm$/],
  ["Fachschaft", /^(fachschaft|fs)$/, /^$/],
  ["KI-Suche", /^(chatgpt(\.com)?|openai|perplexity|claude|gemini)$/, /(^|\.)(chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com)$/],
  ["Google", /^google$/, /(^|\.)google\.[a-z.]{2,6}$|^com\.google\.android\.googlequicksearchbox$/],
  ["Andere Suche", /^(bing|ecosia|duckduckgo)$/, /(^|\.)(bing\.com|ecosia\.org|duckduckgo\.com|qwant\.com|startpage\.com|yahoo\.com)$/],
];

/** Woher kommt der Besuch? Reihenfolge: eigener Link (utm_source), verweisende Seite, App-Browser. */
export function quelle(utm: unknown, verweis: unknown, ua: string, eigenerHost = ""): string {
  const u = typeof utm === "string" ? utm.trim().toLowerCase() : "";
  const perUtm = u && QUELLEN.find(([, kuerzel]) => kuerzel.test(u));
  if (perUtm) return perUtm[0];
  let host = "";
  try {
    host = typeof verweis === "string" && verweis ? new URL(verweis).hostname.toLowerCase() : "";
  } catch {
    /* kein gültiger Verweis */
  }
  if (host === eigenerHost.split(":")[0].toLowerCase()) host = "";
  const perHost = host && QUELLEN.find(([, , muster]) => muster.test(host));
  if (perHost) return perHost[0];
  if (/instagram/i.test(ua)) return "Instagram";
  if (/tiktok|musical_ly|bytedance/i.test(ua)) return "TikTok";
  return host || u ? "Andere Seite" : "direkt";
}

/** Neues Konto der Quelle des heutigen Besuchs zurechnen. Scheitert nie sichtbar. */
export async function kontoZaehlen(jetzt = new Date()) {
  try {
    const h = await headers();
    const ip = ipAus(h);
    const tag = tagIn(jetzt);
    await store().besuchKonto(tag, kennung(tag, ip, h.get("user-agent") ?? ""));
  } catch (e) {
    console.error("Herkunft neuer Konten:", (e as Error).message);
  }
}

export async function zaehlen(pfad: string, ip: string, ua: string, jetzt = new Date(), woher = "direkt") {
  const tag = tagIn(jetzt);
  await store().besuchZaehlen(tag, kennung(tag, ip, ua), pfad, woher);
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

/** Herkunft der letzten 30 Tage, nur für die Betreiber-Übersicht. */
export const herkunft = async (jetzt = new Date()) =>
  (await store().besuchQuellen(tagMinus(tagIn(jetzt), TAGE - 1))).sort((a, b) => b.besucher - a.besucher || b.konten - a.konten);
