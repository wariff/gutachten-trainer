import type { FallKontext } from "./fall-kontext";
import type { Analyse } from "./schemas";
import { hash, oeffne, versiegle } from "./token";

type Inhalt = { analyse: Analyse; ctx: string };

/** Bei Bibliotheksfällen zählen Absätze nicht mit, damit laufende Trainings eine neue Gliederung des Textes überstehen. */
const ctxHash = (c: FallKontext) =>
  hash(`${c.fallId ?? ""}|${c.fallId ? c.sachverhalt.replace(/\s+/g, " ") : c.sachverhalt}|${c.fallfrage}`);

export const versiegleAnalyse = (analyse: Analyse, ctx: FallKontext) => versiegle({ analyse, ctx: ctxHash(ctx) } satisfies Inhalt);

/** Liefert die Analyse nur, wenn sie zu genau diesem Sachverhalt gehört. */
export function oeffneAnalyse(token: string | undefined, ctx: FallKontext): Analyse | null {
  if (!token) return null;
  const inhalt = oeffne<Inhalt>(token);
  return inhalt && inhalt.ctx === ctxHash(ctx) ? inhalt.analyse : null;
}

/** Was der Browser sehen darf: ohne erwartete Merkmale. */
export function oeffentlicheAnalyse(a: Analyse) {
  return {
    fallfrage: a.fallfrage,
    rechtsgebiet: a.rechtsgebiet,
    beteiligte: a.beteiligte,
    istHausarbeit: a.istHausarbeit,
    istEchterRechtsfall: a.istEchterRechtsfall,
    schritte: a.schritte.map(({ titel, schema, schwerpunkt, sachverhaltZeilen }) => ({ titel, schema, schwerpunkt, sachverhaltZeilen })),
  };
}
export type OeffentlicheAnalyse = ReturnType<typeof oeffentlicheAnalyse>;
