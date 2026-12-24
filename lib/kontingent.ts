import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { tagIn } from "./besucher";
import { store } from "./db";
import { env } from "./env";
import { effektiverPlan, topfProzent, topfSchluessel, wirksamerPlan } from "./campus";
import type { Organisation } from "./db/typen";
import { imKonto } from "./llm/konto";
import { KI_REST, PUNKTE, punkteAktiv, punkteEinsetzen, punkteStand, punkteZurueck } from "./punkte";
import { zeitraum, tagText } from "./zeitraum";
import { PLAENE, PUNKTE_PREIS, type Kontingentart, type Plan } from "./plaene";

/** Kalendermonat, gilt nur noch für den Kostentopf der Hochschulen. */
export const monat = (d = new Date()) => d.toISOString().slice(0, 7);
const naechsterErster = (d = new Date()) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).toISOString().slice(0, 10);

/** Laufender Monatszeitraum des Kontos. */
export const zeitraumVon = async (userId: string) => zeitraum(await store().abo(userId));

function weiterAb(plan: Plan, tag: string) {
  const punkte = punkteAktiv();
  const sofort = {
    free: "mit einem größeren Plan",
    plus: punkte ? "mit Punkten oder einem größeren Plan" : "mit einem größeren Plan",
    campus: punkte ? "mit Punkten oder einem eigenen Abo" : "mit einem eigenen Abo",
    examen: punkte ? "mit Punkten" : null,
  }[plan];
  return `Ab dem ${tagText(tag)} geht es weiter${sofort ? `, ${sofort} sofort` : ""}. Deine Texte bleiben gespeichert.`;
}

export class KontingentFehler extends Error {
  status = 402;
  constructor(message: string, public plan: Plan) {
    super(message);
  }
}

/** Anmeldung für KI-Funktionen nötig (HTTP 401). */
export class LoginFehler extends Error {
  status = 401;
  constructor() {
    super("Bitte melde dich an, um die KI-Funktionen zu nutzen. Das ist kostenlos.");
  }
}

/** Login-Pflicht: LOGIN_PFLICHT=1/0 erzwingt; sonst an auf Vercel (Produktion), aus in der Entwicklung. */
export const loginPflicht = () => (process.env.LOGIN_PFLICHT ? process.env.LOGIN_PFLICHT === "1" : !!process.env.VERCEL);

/** Wirft LoginFehler, wenn Login Pflicht ist und die Sitzung zu keinem Konto gehört. */
export async function loginSicherstellen(userId: string) {
  if (loginPflicht() && !(await store().konto(userId)).email) throw new LoginFehler();
}

const TEXT: Record<Kontingentart, string> = {
  auswertung: "Korrekturen",
  eigen: "eigenen Sachverhalten",
  training: "geführten Trainings",
  ocr_seiten: "Seiten Handschrift-Erkennung",
  rep: "Rep-Fallbesprechungen",
};

/**
 * Schutz gegen Mehrfachkonten im Free-Plan:
 * - pro Gerät (verschlüsselte Tageskennung aus IP + Browser) höchstens das Doppelte des Free-Monatskontingents pro Tag,
 * - ein Tagesbudget für alle Free-Nutzer zusammen, damit die KI-Kosten nie ausufern.
 */
const FREE_TAG_GERAET = (art: Kontingentart) => Number(process.env.FREE_PRO_GERAET_FAKTOR || 2) * PLAENE.free.limits[art];
const FREE_TAG_GESAMT = (art: Kontingentart): number =>
  ({
    auswertung: Number(process.env.FREE_TAGESBUDGET_AUSWERTUNG || 200),
    training: Number(process.env.FREE_TAGESBUDGET_TRAINING || 200),
    rep: Number(process.env.FREE_TAGESBUDGET_REP || 60),
    eigen: Infinity, // zählt schon als Auswertung
    ocr_seiten: 0,
  })[art];

async function geraetKennung(tag: string): Promise<string | null> {
  try {
    const h = await headers();
    const ip = (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "").trim();
    if (!ip) return null;
    const geheim = process.env.ANALYSE_SECRET || env.supabaseService() || "gt-lokal";
    return createHmac("sha256", geheim).update(`free|${tag}|${ip}|${h.get("user-agent") ?? ""}`).digest("hex").slice(0, 32);
  } catch {
    return null; // außerhalb einer Anfrage (Tests, Skripte)
  }
}

async function freeSchutz(art: Kontingentart, menge: number) {
  const s = store();
  const tag = tagIn();
  const geraet = await geraetKennung(tag);
  const gesamt = await s.zaehlerErhoehen(`free-gesamt:${art}`, tag, menge);
  if (gesamt > FREE_TAG_GESAMT(art)) {
    await s.zaehlerErhoehen(`free-gesamt:${art}`, tag, -menge);
    throw new KontingentFehler(`Die kostenlosen ${TEXT[art]} sind für heute ausgeschöpft. Morgen geht es weiter, mit einem Abo sofort.`, "free");
  }
  if (geraet) {
    const n = await s.zaehlerErhoehen(`free-geraet:${art}:${geraet}`, tag, menge);
    if (n > FREE_TAG_GERAET(art)) {
      await s.zaehlerErhoehen(`free-geraet:${art}:${geraet}`, tag, -menge);
      await s.zaehlerErhoehen(`free-gesamt:${art}`, tag, -menge);
      throw new KontingentFehler(`Auf diesem Gerät sind die kostenlosen ${TEXT[art]} für heute aufgebraucht. Mit einem Abo geht es sofort weiter.`, "free");
    }
  }
}

/** Gegenstück zu freeSchutz bei fehlgeschlagener Verarbeitung (gleiche Anfrage → gleiche Kennung). */
async function freeZurueck(art: Kontingentart, menge: number) {
  const s = store();
  const tag = tagIn();
  const geraet = await geraetKennung(tag);
  await s.zaehlerErhoehen(`free-gesamt:${art}`, tag, -menge);
  if (geraet) await s.zaehlerErhoehen(`free-geraet:${art}:${geraet}`, tag, -menge);
}

/** Was ein Vorgang gekostet hat: `punkte` > 0, wenn er aus gekauften Punkten bezahlt wurde. Wird für die Erstattung gebraucht. */
export type Buchung = { plan: Plan; art: Kontingentart; menge: number; zeitraum: string; verbraucht: number; limit: number; punkte: number };

/** Meldung, wenn die Kostengrenze des Kontos oder der Topf der Hochschule erreicht ist, sonst null. */
async function kostenSperre({ plan, org }: { plan: Plan; org: Organisation | null }, nutzung: Record<string, number>, ende: string) {
  if ((nutzung[KI_KOSTEN] ?? 0) >= PLAENE[plan].deckelCent * 1000) return `Du hast die Nutzungsgrenze für diesen Monat erreicht. ${weiterAb(plan, ende)}`;
  if (org && (await topfProzent(org, monat())) >= 100) return `Das gemeinsame KI-Kontingent deiner Hochschule für diesen Monat ist aufgebraucht. ${weiterAb(plan, naechsterErster())}`;
  return null;
}

/**
 * Prüft Monatskontingent und Kostengrenze und zählt bei Erfolg hoch. Reicht eines davon nicht, werden Punkte eingesetzt
 * (nicht mit `ohnePunkte`; auch in Free, damit gekaufte Punkte nach dem Abo-Ende nutzbar bleiben). Wirft sonst KontingentFehler (HTTP 402).
 */
export async function verbrauche(userId: string, art: Kontingentart, menge = 1, { ohnePunkte = false } = {}): Promise<Buchung> {
  const s = store();
  await loginSicherstellen(userId);
  const w = await wirksamerPlan(userId);
  const { plan } = w;
  const { start, ende } = zeitraum(w.abo);
  const limit = PLAENE[plan].limits[art];
  const nutzung = await s.nutzung(userId, start);
  const vorher = nutzung[art] ?? 0;
  const buchung = { plan, art, menge, zeitraum: start, limit };
  const aufgebraucht = (n: number) => `Dein Kontingent für diesen Monat ist aufgebraucht: ${n} von ${limit} ${TEXT[art]}. ${weiterAb(plan, ende)}`;

  let meldung: string;
  if (vorher + menge > limit) {
    meldung = limit === 0 ? `${art === "eigen" ? "Korrekturen zu eigenen Sachverhalten" : TEXT[art]} sind im Plan ${PLAENE[plan].name} nicht enthalten.` : aufgebraucht(vorher);
  } else {
    const sperre = await kostenSperre(w, nutzung, ende);
    if (!sperre) {
      if (plan === "free" && art !== "eigen") await freeSchutz(art, menge); // eigene Sachverhalte zählen dort schon als Auswertung
      const verbraucht = await s.nutzungErhoehen(userId, start, art, menge);
      if (verbraucht <= limit) return { ...buchung, verbraucht, punkte: 0 };
      // Gleichzeitige Anfragen: nur so viele durchlassen, wie das Kontingent erlaubt.
      await erstatte(userId, { ...buchung, verbraucht, punkte: 0 });
      meldung = aufgebraucht(limit);
    } else meldung = sperre;
  }
  const preis = ohnePunkte ? 0 : (PUNKTE_PREIS[art] ?? 0) * menge;
  if (preis) {
    if (await punkteEinsetzen(userId, preis)) return { ...buchung, plan: plan === "free" ? "plus" : plan, verbraucht: vorher, punkte: preis }; // bezahlt, also voller Umfang
    const guthaben = await punkteStand(userId);
    if (guthaben > 0) meldung += ` Dein Guthaben von ${guthaben} ${guthaben === 1 ? "Punkt" : "Punkten"} reicht nicht, nötig sind ${preis}.`;
  }
  throw new KontingentFehler(meldung, plan);
}

/** Bei fehlgeschlagener Verarbeitung Kontingent oder Punkte zurückgeben. */
export async function erstatte(userId: string, b: Buchung) {
  if (b.punkte) return punkteZurueck(userId, b.punkte);
  await store().nutzungErhoehen(userId, b.zeitraum, b.art, -b.menge);
  if (b.art !== "eigen" && b.plan === "free") await freeZurueck(b.art, b.menge).catch(() => {});
}

/** Zähler der tatsächlichen KI-Kosten je Konto und Monat, in Tausendstel Cent (gebucht in llm/budget.ts). */
export const KI_KOSTEN = "ki_kosten";

/** Verbrauchter Anteil der Kostengrenze in Prozent (0 bis 100). */
export const deckelProzent = (nutzung: Record<string, number>, plan: Plan) =>
  Math.min(100, Math.round((nutzung[KI_KOSTEN] ?? 0) / (PLAENE[plan].deckelCent * 10)));

/**
 * Führt einen KI-Vorgang auf Rechnung eines Kontos aus. Vorher wird die Kostengrenze des Plans geprüft: Sie zählt echte
 * Tokenkosten und schützt damit auch dann, wenn einzelne Vorgänge teurer sind als geschätzt. Ein begonnener Vorgang läuft zu Ende.
 */
export async function mitDeckel<T>(userId: string, fn: () => Promise<T>): Promise<T> {
  const w = await wirksamerPlan(userId);
  const { start, ende } = zeitraum(w.abo);
  const rechnung = { userId, zeitraum: start, campusTopf: w.org && topfSchluessel(w.org.id), punkte: false };
  // Aus Punkten bezahlte Vorgänge haben ihr eigenes KI-Budget, auch für spätere Antworten und Rückfragen.
  if (((await store().nutzung(userId, PUNKTE))[KI_REST] ?? 0) > 0) return imKonto({ ...rechnung, punkte: true }, fn);
  const sperre = await kostenSperre(w, await store().nutzung(userId, start), ende);
  if (sperre) throw new KontingentFehler(sperre, w.plan);
  return imKonto(rechnung, fn);
}

export async function planVon(userId: string): Promise<Plan> {
  return effektiverPlan(userId);
}

/** Funktionen, die es nur im Abo oder zu einer mit Punkten bezahlten Korrektur gibt (Musterlösung, Tutor-Rückfragen). Wirft KontingentFehler (402). */
export async function aboSicherstellen(userId: string, funktion: string) {
  await loginSicherstellen(userId);
  const plan = await effektiverPlan(userId);
  if (plan === "free" && !(((await store().nutzung(userId, PUNKTE))[KI_REST] ?? 0) > 0)) throw new KontingentFehler(`${funktion} gibt es ab dem Plan Plus.`, plan);
  return plan;
}
