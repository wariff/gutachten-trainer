import { OEFFENTLICH } from "./fallbibliothek/oeffentlich";
import { STRAF } from "./fallbibliothek/straf";
import { ZIVIL } from "./fallbibliothek/zivil";

export type Fall = {
  id: string;
  titel: string;
  rechtsgebiet: string;
  sachverhalt: string;
  fallfrage: string;
  /** Nur für die KI – wird dem Nutzer nie angezeigt. */
  loesungsskizze: string;
};

export type Schwierigkeit = "anfaenger" | "fortgeschritten" | "examen";

export type FallMeta = {
  konzepte: string[];
  schwierigkeit: Schwierigkeit;
  /** Wer die Skizze juristisch geprüft hat (Person mit 1. Staatsexamen); null = noch niemand. */
  geprueftVon: string | null;
};

/** Ein Eintrag der Fallbibliothek (lib/fallbibliothek/*): Fall und Zuordnung für Lernermodell und Fallauswahl. */
export type FallEintrag = Fall & Omit<FallMeta, "geprueftVon"> & { geprueftVon?: string };

const EINTRAEGE: FallEintrag[] = [...ZIVIL, ...STRAF, ...OEFFENTLICH];

export const FAELLE: Fall[] = EINTRAEGE.map(({ id, titel, rechtsgebiet, sachverhalt, fallfrage, loesungsskizze }) => ({
  id, titel, rechtsgebiet, sachverhalt, fallfrage, loesungsskizze,
}));

export const FALL_META: Record<string, FallMeta> = Object.fromEntries(
  EINTRAEGE.map(({ id, konzepte, schwierigkeit, geprueftVon }) => [id, { konzepte, schwierigkeit, geprueftVon: geprueftVon ?? null }]),
);

export function findeFall(id: string) {
  return FAELLE.find((f) => f.id === id);
}

export const fallMeta = (id: string): FallMeta => FALL_META[id] ?? { konzepte: [], schwierigkeit: "fortgeschritten", geprueftVon: null };

export type OeffentlicherFall = Omit<Fall, "loesungsskizze"> & { schwierigkeit?: Schwierigkeit };
/** Leichte Fassung ohne Sachverhalt für Menü, Startseite und Profil (steckt in jeder Seite, daher klein). */
export type FallKarte = Omit<OeffentlicherFall, "sachverhalt">;

/** Fälle ohne Lösungsskizze – nur diese dürfen an den Browser. */
export function oeffentlicheFaelle(): OeffentlicherFall[] {
  return FAELLE.map(({ loesungsskizze: _, ...f }) => ({ ...f, schwierigkeit: fallMeta(f.id).schwierigkeit }));
}

export function fallKarten(): FallKarte[] {
  return oeffentlicheFaelle().map(({ sachverhalt: _, ...f }) => f);
}
