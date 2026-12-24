import type { FallKarte } from "./faelle";
import { gebiet } from "./format";
import type { Verlauf } from "./speicher";

export type Vorschlag = { fall: FallKarte; grund: "weitermachen" | "neu" | "wiederholen" };

const RANG = { anfaenger: 0, fortgeschritten: 1, examen: 2 } as const;
const WOCHE = 7 * 86_400_000;

/**
 * Was als Nächstes dran ist: zuerst der angefangene Fall, dann offene Fälle passend zum Niveau und
 * abwechselnd aus den Rechtsgebieten, danach Wiederholungen. Ein schwacher Fall, der mindestens eine
 * Woche liegt, kommt schon vorher wieder (verteiltes Üben). So gibt es auch dann etwas zu tun, wenn
 * alle Fälle bearbeitet sind.
 */
export function naechsteFaelle(
  faelle: FallKarte[],
  verlauf: Verlauf,
  letzter: string | null,
  { anzahl = 5, jetzt = Date.now() } = {},
): { haupt: Vorschlag; weitere: Vorschlag[]; alleFertig: boolean } {
  const versuche = (f: FallKarte) => verlauf[f.id] ?? [];
  const bester = (f: FallKarte) => Math.max(...versuche(f).map((v) => v.punkte));
  const liegt = (f: FallKarte) => jetzt - new Date(versuche(f).at(-1)!.datum).getTime();
  const fertig = faelle.filter((f) => versuche(f).length);
  const offen = faelle.filter((f) => !versuche(f).length);

  // Niveau: ab drei Fällen mit 7 Punkten im Schnitt eine Stufe höher, ab zehn Fällen mit 9 Punkten Examen.
  const schnitt = fertig.reduce((s, f) => s + bester(f), 0) / Math.max(1, fertig.length);
  const ziel = fertig.length >= 10 && schnitt >= 9 ? 2 : fertig.length >= 3 && schnitt >= 7 ? 1 : 0;
  const abstand = (f: FallKarte) => Math.abs(RANG[f.schwierigkeit ?? "fortgeschritten"] - ziel);

  // Reihum aus den Rechtsgebieten, beginnend hinter dem zuletzt geübten.
  const gebiete = [...new Set(faelle.map((f) => gebiet(f.rechtsgebiet)))];
  const zuletzt = faelle.find((f) => f.id === letzter);
  const ab = zuletzt ? gebiete.indexOf(gebiet(zuletzt.rechtsgebiet)) + 1 : 0;
  const reihen = gebiete.map((_, i) => {
    const g = gebiete[(ab + i) % gebiete.length];
    return offen.filter((f) => gebiet(f.rechtsgebiet) === g && f.id !== letzter).sort((a, b) => abstand(a) - abstand(b));
  });
  const neu: Vorschlag[] = [];
  for (let i = 0; reihen.some((r) => r[i]); i++) for (const r of reihen) if (r[i]) neu.push({ fall: r[i], grund: "neu" });

  // Wiederholen: erst was eine Woche liegt, darin die schwächsten zuerst.
  const wieder: Vorschlag[] = fertig
    .filter((f) => f.id !== letzter || fertig.length === 1)
    .sort((a, b) => Number(liegt(b) >= WOCHE) - Number(liegt(a) >= WOCHE) || bester(a) - bester(b) || liegt(b) - liegt(a))
    .map((fall) => ({ fall, grund: "wiederholen" }));
  const faellig = wieder.filter((v) => liegt(v.fall) >= WOCHE && bester(v.fall) < 7).slice(0, 1);

  const angefangen: Vorschlag[] = zuletzt && !versuche(zuletzt).length ? [{ fall: zuletzt, grund: "weitermachen" }] : [];
  const vorn = [...angefangen, ...neu.slice(0, anzahl - angefangen.length - (neu.length ? faellig.length : 0)), ...faellig];
  const liste = [...vorn, ...wieder.filter((w) => !vorn.some((v) => v.fall.id === w.fall.id))].slice(0, anzahl);
  return { haupt: liste[0], weitere: liste.slice(1), alleFertig: !offen.length };
}
