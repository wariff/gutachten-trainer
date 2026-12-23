import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { tagIn } from "./besucher";
import { store } from "./db";
import { env } from "./env";
import { effektiverPlan } from "./campus";
import { PLAENE, type Kontingentart, type Plan } from "./plaene";

export const monat = (d = new Date()) => d.toISOString().slice(0, 7);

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
  auswertung: "Auswertungen",
  training: "geführte Trainings",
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
    throw new KontingentFehler(`Die kostenlosen ${TEXT[art]} sind für heute ausgeschöpft. Morgen geht es weiter – mit einem Abo sofort.`, "free");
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

/** Prüft das Monatskontingent und zählt bei Erfolg hoch. Wirft KontingentFehler (HTTP 402). */
export async function verbrauche(userId: string, art: Kontingentart, menge = 1): Promise<{ plan: Plan; verbraucht: number; limit: number }> {
  const s = store();
  await loginSicherstellen(userId);
  const plan = await effektiverPlan(userId);
  const limit = PLAENE[plan].limits[art];
  const vorher = (await s.nutzung(userId, monat()))[art] ?? 0;
  if (vorher + menge > limit) {
    throw new KontingentFehler(
      limit === 0
        ? `${TEXT[art]} sind im Plan ${PLAENE[plan].name} nicht enthalten.`
        : `Monatskontingent erreicht: ${limit} ${TEXT[art]} im Plan ${PLAENE[plan].name}.`,
      plan
    );
  }
  if (plan === "free") await freeSchutz(art, menge);
  const verbraucht = await s.nutzungErhoehen(userId, monat(), art, menge);
  return { plan, verbraucht, limit };
}

/** Bei fehlgeschlagener Verarbeitung Kontingent zurückgeben. */
export async function erstatte(userId: string, art: Kontingentart, menge = 1) {
  await store().nutzungErhoehen(userId, monat(), art, -menge);
  if ((await effektiverPlan(userId)) === "free") await freeZurueck(art, menge).catch(() => {});
}

export async function planVon(userId: string): Promise<Plan> {
  return effektiverPlan(userId);
}

/** Funktionen, die es nur im Abo gibt (Musterlösung, Tutor-Rückfragen). Wirft KontingentFehler (402). */
export async function aboSicherstellen(userId: string, funktion: string) {
  await loginSicherstellen(userId);
  const plan = await effektiverPlan(userId);
  if (plan === "free") throw new KontingentFehler(`${funktion} gibt es ab dem Plan Plus.`, plan);
  return plan;
}
