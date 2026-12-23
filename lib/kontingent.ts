import { store } from "./db";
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
  const verbraucht = await s.nutzungErhoehen(userId, monat(), art, menge);
  return { plan, verbraucht, limit };
}

/** Bei fehlgeschlagener Verarbeitung Kontingent zurückgeben. */
export async function erstatte(userId: string, art: Kontingentart, menge = 1) {
  await store().nutzungErhoehen(userId, monat(), art, -menge);
}

export async function planVon(userId: string): Promise<Plan> {
  return effektiverPlan(userId);
}
