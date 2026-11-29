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
