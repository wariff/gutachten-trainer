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
  /** Pflicht bei frei lizenzierten Werken (OpenRewi): z. B. "CC BY-SA 4.0" – Namensnennung über quelle.titel. */
  lizenz?: string;
  /** Datum der Aufnahme (JJJJ-MM-TT) */
  aufgenommen: string;
};

/** Nur diese Quellen sind zulässig (seriös, frei zugänglich). */
export const ERLAUBTE_QUELLEN = [
  "www.gesetze-im-internet.de",
  "www.rechtsprechung-im-internet.de",
  "www.bundesverfassungsgericht.de",
  "www.bundesgerichtshof.de",
  "zjs-online.com",
  "www.zjs-online.com",
  "www.zis-online.com",
  "www.hrr-strafrecht.de",
  "openrewi.org",
] as const;

/** Quellen mit offener Lizenz: Einträge daraus müssen die Lizenz angeben. */
export const LIZENZ_PFLICHT: Record<string, string> = { "openrewi.org": "CC BY-SA 4.0" };

export const RECHERCHE: WissensEintrag[] = [];

/** Formale Prüfung eines Eintrags (Quelle, Lizenz, Länge, Zitate). Liefert Fehlertexte, leer = in Ordnung. */
export function eintragMaengel(e: WissensEintrag): string[] {
  const m: string[] = [];
  let host = "";
  try {
    const u = new URL(e.quelle.url);
    host = u.host;
    if (u.protocol !== "https:") m.push("Quelle nicht https");
  } catch {
    m.push("Quell-URL ungültig");
  }
  if (host && !(ERLAUBTE_QUELLEN as readonly string[]).includes(host)) m.push(`Quelle ${host} nicht zulässig`);
  if (host && LIZENZ_PFLICHT[host] && e.lizenz !== LIZENZ_PFLICHT[host]) m.push(`Lizenzangabe ${LIZENZ_PFLICHT[host]} fehlt`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.id)) m.push("ID ungültig");
  if (e.quelle.titel.trim().length <= 3) m.push("Quellentitel fehlt");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e.quelle.abgerufen) || !/^\d{4}-\d{2}-\d{2}$/.test(e.aufgenommen)) m.push("Datum ungültig");
  if (e.text.length < 20 || e.text.length > 700) m.push("Textlänge außerhalb 20–700");
  if (!e.stichwoerter.length) m.push("Stichwörter fehlen");
  for (const z of e.text.match(/[„"“]([^"“”]+)[“”"]/g) ?? []) if (z.split(/\s+/).length > 20) m.push("wörtliches Zitat über 20 Wörter");
  return m;
}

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
