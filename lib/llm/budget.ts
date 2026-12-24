import { tagIn } from "../besucher";
import { store } from "../db";
import { kostenCent, type Nutzung } from "./kosten";
import { aktuellesKonto } from "./konto";

/**
 * Harte Kostenbremse für die ganze Seite: Vor jedem KI-Aufruf wird geprüft, ob das Tages- und das Monatsbudget
 * noch reicht. Der Stand liegt in der Datenbank und gilt damit für alle Server-Instanzen.
 * Gleichzeitige Aufrufe können das Budget um ihre eigenen Kosten überschreiten.
 */
export const BUDGET = {
  tag: () => Number(process.env.KI_TAGESBUDGET_CENT || 200),
  monat: () => Number(process.env.KI_MONATSBUDGET_CENT || 2000),
};
const SCHLUESSEL = "ki-kosten";
const GENAU = 1000; // Zähler in Tausendstel Cent

export class BudgetFehler extends Error {
  constructor() {
    super("Die KI-Funktionen machen gerade Pause, weil das Budget der Seite ausgeschöpft ist. Bitte versuche es später noch einmal. Deine Texte bleiben gespeichert.");
  }
}

export async function kiStand(jetzt = new Date()): Promise<{ tag: number; monat: number }> {
  const tag = tagIn(jetzt);
  const [t, m] = await Promise.all([tag, tag.slice(0, 7)].map((z) => store().zaehlerErhoehen(SCHLUESSEL, z, 0)));
  return { tag: t / GENAU, monat: m / GENAU };
}

/** Wirft, wenn kein Budget mehr da ist. Ist der Stand nicht lesbar, wird ebenfalls nichts ausgegeben. */
export async function budgetSicherstellen() {
  const s = await kiStand();
  if (s.tag >= BUDGET.tag() || s.monat >= BUDGET.monat()) throw new BudgetFehler();
}

/** Nach jedem Aufruf: Kosten zählen und einzeln festhalten (ohne Inhalte, ohne Bezug zur Person). */
export async function kostenBuchen(route: string, modell: string, u: Nutzung) {
  const cent = kostenCent(modell, u);
  const tag = tagIn();
  const menge = Math.ceil(cent * GENAU);
  const konto = aktuellesKonto();
  const monat = new Date().toISOString().slice(0, 7);
  const aufKonto = !konto ? [] : konto.punkte ? [store().nutzungErhoehen(konto.userId, "punkte", "ki_rest", -menge)] : [
    store().nutzungErhoehen(konto.userId, konto.zeitraum, "ki_kosten", menge),
    ...(konto.campusTopf ? [store().zaehlerErhoehen(konto.campusTopf, monat, menge)] : []),
  ];
  const r = await Promise.allSettled([
    ...aufKonto,
    store().zaehlerErhoehen(SCHLUESSEL, tag, menge),
    store().zaehlerErhoehen(SCHLUESSEL, tag.slice(0, 7), menge),
    store().kiNutzungSpeichern({
      route, modell, kostenCent: cent, ausgabe: u.output_tokens,
      eingabe: u.input_tokens + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0),
    }),
  ]);
  for (const x of r) if (x.status === "rejected") console.error("KI-Kosten nicht gebucht:", (x.reason as Error)?.message);
}
