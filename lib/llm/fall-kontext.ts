import { findeFall } from "../faelle";
import { rechtsgebietVon, type Rechtsgebiet } from "../wissen/bausteine";
import { MAX } from "./route-helfer";

export type FallKontext = {
  fallId: string | null;
  sachverhalt: string;
  fallfrage: string;
  gebiet: Rechtsgebiet;
  loesungsskizze: string | null;
};

/** Löst Bibliotheksfall oder eigenen Sachverhalt auf. Lösungsskizze bleibt serverseitig. */
export function fallKontext(b: { fallId?: string; sachverhalt?: string; fallfrage?: string; eigenerSachverhalt?: string; eigeneFallfrage?: string }): FallKontext | string {
  const fall = b.fallId && b.fallId !== "eigen" ? findeFall(b.fallId) : undefined;
  if (fall) {
    return { fallId: fall.id, sachverhalt: fall.sachverhalt, fallfrage: fall.fallfrage, gebiet: rechtsgebietVon(fall.rechtsgebiet), loesungsskizze: fall.loesungsskizze };
  }
  const sachverhalt = (b.sachverhalt ?? b.eigenerSachverhalt ?? "").trim();
  const fallfrage = (b.fallfrage ?? b.eigeneFallfrage ?? "").trim();
  if (!sachverhalt) return "Sachverhalt fehlt.";
  if (sachverhalt.length > MAX.sachverhalt || fallfrage.length > MAX.fallfrage) return "Sachverhalt oder Fallfrage zu lang.";
  return { fallId: null, sachverhalt, fallfrage, gebiet: rechtsgebietVon(`${sachverhalt} ${fallfrage}`), loesungsskizze: null };
}

/**
 * Wie fallKontext, kennt aber auch Kursfälle aus der Datenbank (mit Zugriffsprüfung)
 * und deren Lösungsskizzen. Für Bibliotheksfälle identisch.
 */
export async function fallKontextAsync(
  b: Parameters<typeof fallKontext>[0],
  userId: string
): Promise<FallKontext | string> {
  if (b.fallId && b.fallId !== "eigen" && !findeFall(b.fallId)) {
    const { store } = await import("../db");
    const { fallZugriff } = await import("../campus");
    const fall = await store().fall(b.fallId);
    if (!fall || !(await fallZugriff(userId, fall))) return "Fall nicht gefunden oder kein Zugriff.";
    const skizze = await store().skizze(fall.id);
    return { fallId: fall.id, sachverhalt: fall.sachverhalt, fallfrage: fall.fallfrage, gebiet: fall.rechtsgebiet, loesungsskizze: skizze?.gliederung ?? null };
  }
  return fallKontext(b);
}
