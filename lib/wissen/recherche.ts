/**
 * Recherchiertes Wissen für die Agenten (Gutachtenstil, Prüfungsaufbau, examensrelevante Rechtsprechung).
 * Wird zweimal pro Woche automatisch aus seriösen, frei zugänglichen Quellen ergänzt – siehe docs/wissen-recherche.md.
 * Regeln: Inhalt in EIGENEN WORTEN (keine Übernahme fremder Texte), jede Aussage mit Quelle,
 * Normzitate müssen den automatischen Normen-Check bestehen (tests/unit/wissen-recherche.test.ts).
 */
export type WissensEintrag = {
  /** eindeutig, klein, mit Bindestrichen, z. B. "gutachtenstil-obersatz-konkret" */
  id: string;
  thema: "gutachtenstil" | "pruefungsaufbau" | "rechtsprechung" | "klausurtechnik" | "definition";
  rechtsgebiet: "zivilrecht" | "strafrecht" | "oeffentliches-recht" | "allgemein";
  /** Stichwörter für die Suche (klein geschrieben) */
  stichwoerter: string[];
  /** Kernaussage in eigenen Worten, 20–700 Zeichen */
  text: string;
  quelle: { titel: string; url: string; abgerufen: string };
  /** Datum der Aufnahme (JJJJ-MM-TT) */
  aufgenommen: string;
};

/** Nur diese Quellen sind zulässig (seriös, frei zugänglich). */
export const ERLAUBTE_QUELLEN = ["www.gesetze-im-internet.de", "zjs-online.com", "www.zjs-online.com", "www.bundesgerichtshof.de"] as const;

export const RECHERCHE: WissensEintrag[] = [];

export function wissenFinden(stichwort: string, max = 4): WissensEintrag[] {
  const s = stichwort.trim().toLowerCase();
  if (!s) return [];
  const woerter = s.split(/\s+/).filter((w) => w.length > 2);
  const punkte = (e: WissensEintrag) => {
    const heu = `${e.id} ${e.stichwoerter.join(" ")} ${e.text}`.toLowerCase();
    return (e.stichwoerter.some((w) => w === s) ? 5 : 0) + woerter.filter((w) => heu.includes(w)).length;
  };
  return RECHERCHE.map((e) => [e, punkte(e)] as const)
    .filter(([, p]) => p > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([e]) => e);
}
