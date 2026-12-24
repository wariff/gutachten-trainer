import { BETREIBER, istEntwurf } from "./betreiber";
import { store } from "./db";
import { PUNKT_DECKEL_CENT, PUNKTE_PAKETE, type PaketKey } from "./plaene";

/** Fester "Zeitraum" in usage_counters: Gekaufte Punkte verfallen nicht zum Monatswechsel. */
export const PUNKTE = "punkte";
/** Restliches KI-Budget aus eingesetzten Punkten, in Tausendstel Cent. */
export const KI_REST = "ki_rest";

/** Verkauf nur mit PUNKTE_AKTIV=1. Mit echtem Stripe-Schlüssel erst, wenn die Betreiberangaben vollständig sind. */
export const punkteAktiv = () =>
  process.env.PUNKTE_AKTIV === "1" && !((istEntwurf() || BETREIBER.kleinunternehmer === null) && /_live_/.test(process.env.STRIPE_SECRET_KEY ?? ""));

export const punkteStand = async (userId: string) => (await store().nutzung(userId, PUNKTE)).guthaben ?? 0;

/** Bucht Punkte ab und gibt dafür KI-Budget frei. false, wenn das Guthaben nicht reicht. */
export async function punkteEinsetzen(userId: string, n: number): Promise<boolean> {
  const s = store();
  const stand = await s.nutzung(userId, PUNKTE);
  if ((stand.guthaben ?? 0) < n) return false;
  if ((await s.nutzungErhoehen(userId, PUNKTE, "guthaben", -n)) < 0) {
    await s.nutzungErhoehen(userId, PUNKTE, "guthaben", n); // gleichzeitige Anfrage war schneller
    return false;
  }
  // Ein überzogener Rest aus einem früheren Vorgang geht nicht zulasten der neuen Punkte.
  await s.nutzungErhoehen(userId, PUNKTE, KI_REST, n * PUNKT_DECKEL_CENT * 1000 - Math.min(0, stand[KI_REST] ?? 0));
  return true;
}

export async function punkteZurueck(userId: string, n: number) {
  await store().nutzungErhoehen(userId, PUNKTE, "guthaben", n);
  await store().nutzungErhoehen(userId, PUNKTE, KI_REST, -n * PUNKT_DECKEL_CENT * 1000);
}

/** Schreibt ein bezahltes Paket gut, je Bezahlvorgang genau einmal (Webhook und Rückkehr zur Seite melden denselben Kauf). */
export async function paketGutschreiben(userId: string, paket: PaketKey, checkoutId: string): Promise<boolean> {
  const s = store();
  await s.nutzerSichern(userId);
  const beleg = `kauf:${checkoutId}`;
  if ((await s.nutzungErhoehen(userId, PUNKTE, beleg, 1)) !== 1) return false;
  try {
    await s.nutzungErhoehen(userId, PUNKTE, "guthaben", PUNKTE_PAKETE[paket].punkte);
  } catch (e) {
    await s.nutzungErhoehen(userId, PUNKTE, beleg, -1); // Stripe meldet den Kauf erneut
    throw e;
  }
  return true;
}
