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

export const RECHERCHE: WissensEintrag[] = [
  {
    id: "klausur-rechtswidrigkeit-ohne-indizformel",
    thema: "klausurtechnik",
    rechtsgebiet: "strafrecht",
    stichwoerter: [
      "rechtswidrigkeit",
      "indiziert",
      "indizwirkung",
      "rechtfertigungsgründe",
      "deliktsaufbau",
    ],
    text: "Die Rechtswidrigkeit in der Klausur nicht mit der Formel einleiten, die Tatbestandsmäßigkeit indiziere die Rechtswidrigkeit. Die Formel stammt aus einem überholten, wertfreien Tatbestandsverständnis und beschreibt den heutigen Zusammenhang nur ungenau. Im Regelfall genügt die knappe Feststellung, dass keine Rechtfertigungsgründe ersichtlich sind und der Täter daher rechtswidrig handelte.",
    quelle: {
      titel:
        "Burek, Die Tatbestandsmäßigkeit indiziert die Rechtswidrigkeit – oder etwa nicht?, ZJS 6/2026, S. 1219",
      url: "https://www.zjs-online.com/dat/artikel/2026_6_2089.pdf",
      abgerufen: "2026-12-24",
    },
    aufgenommen: "2026-12-24",
  },
  {
    id: "aufbau-verwerflichkeit-240-253-stgb",
    thema: "pruefungsaufbau",
    rechtsgebiet: "strafrecht",
    stichwoerter: [
      "verwerflichkeit",
      "nötigung",
      "erpressung",
      "offener tatbestand",
      "rechtswidrigkeit",
      "§ 240",
      "§ 253",
    ],
    text: "Bei Nötigung (§ 240 StGB) und Erpressung (§ 253 StGB) reicht in der Rechtswidrigkeit nicht das Fehlen von Rechtfertigungsgründen (sog. offene Tatbestände). Die Verwerflichkeit nach Abs. 2 ist positiv festzustellen. Nach wohl überwiegender Auffassung geschieht das als Rechtswidrigkeitsmerkmal auf der Ebene der Rechtswidrigkeit; die Gegenauffassung prüft sie wegen ihrer tatbestandsbegrenzenden Funktion schon im Tatbestand.",
    quelle: {
      titel:
        "Burek, Die Tatbestandsmäßigkeit indiziert die Rechtswidrigkeit – oder etwa nicht?, ZJS 6/2026, S. 1219",
      url: "https://www.zjs-online.com/dat/artikel/2026_6_2089.pdf",
      abgerufen: "2026-12-24",
    },
    aufgenommen: "2026-12-24",
  },
  {
    id: "rspr-raub-raeuberischer-diebstahl-gewahrsam",
    thema: "rechtsprechung",
    rechtsgebiet: "strafrecht",
    stichwoerter: [
      "raub",
      "räuberischer diebstahl",
      "gewahrsam",
      "gewahrsamsenklave",
      "wegnahme vollendet",
      "§ 249",
      "§ 252",
    ],
    text: "BGH, 21.1.2026 – 3 StR 546/25: § 252 StGB verlangt eine vollendete Wegnahme, also bei der ersten Gewalt bereits erlangten Gewahrsam; Gewalt zur Erlangung des Gewahrsams ist Raub (§ 249 StGB). In der fremden Wohnung entsteht neuer Gewahrsam erst, wenn der Täter die Sache in eine ihm allein zugeordnete Enklave bringt (z. B. Hosentasche, Rucksack). Wer sperrige Beute offen in den Händen trägt und die Bewohnerin vor der Tür umstößt, begeht Raub. Ihre Gebrechlichkeit ändert daran nichts.",
    quelle: {
      titel:
        "Dölling, Besprechung zu BGH, Beschl. v. 21.1.2026 – 3 StR 546/25, ZJS 6/2026, S. 1334",
      url: "https://www.zjs-online.com/dat/artikel/2026_6_2097.pdf",
      abgerufen: "2026-12-24",
    },
    aufgenommen: "2026-12-24",
  },
  {
    id: "rspr-bandenraub-zwei-mitglieder-vorsatz",
    thema: "rechtsprechung",
    rechtsgebiet: "strafrecht",
    stichwoerter: [
      "bandenraub",
      "diebesbande",
      "bande",
      "exzess",
      "§ 250",
      "§ 244a",
    ],
    text: "BGH, 21.1.2026 – 3 StR 546/25: Für Bandenraub (§ 250 Abs. 1 Nr. 2 StGB) genügt, dass Mitglieder einer Diebesbande spontan zum Raub übergehen. Mindestens zwei Bandenmitglieder müssen den Einsatz der Nötigungsmittel aber in ihren Vorsatz aufnehmen. Wendet nur eines einseitig Gewalt an, während das andere draußen sichert und nichts davon weiß, liegt kein Bandenraub vor. In der Klausur nicht vom schweren Bandendiebstahl (§ 244a StGB) auf den Bandenraub schließen, sondern ihn eigenständig prüfen.",
    quelle: {
      titel:
        "Dölling, Besprechung zu BGH, Beschl. v. 21.1.2026 – 3 StR 546/25, ZJS 6/2026, S. 1334",
      url: "https://www.zjs-online.com/dat/artikel/2026_6_2097.pdf",
      abgerufen: "2026-12-24",
    },
    aufgenommen: "2026-12-24",
  },
  {
    id: "rspr-raub-verdraengt-schweren-bandendiebstahl",
    thema: "rechtsprechung",
    rechtsgebiet: "strafrecht",
    stichwoerter: [
      "konkurrenzen",
      "raub",
      "schwerer bandendiebstahl",
      "spezialität",
      "§ 249",
      "§ 244a",
      "§ 244",
    ],
    text: "BGH, 21.1.2026 – 3 StR 546/25: Der vollendete Raub (§ 249 Abs. 1 StGB) verdrängt aus Spezialität den in ihm enthaltenen Diebstahl, auch wenn dieser nach § 244 Abs. 1 StGB qualifiziert ist oder § 244a Abs. 1 StGB erfüllt; sonst würde der Diebstahl doppelt berücksichtigt. Die h.L. sieht es ebenso. Dölling kritisiert das: Liegt nur einfacher Raub vor, dürfe § 244a StGB nicht verdrängt werden, weil sonst die bandenmäßige Begehung im Schuldspruch fehle; ein Bandenraub verdränge ihn dagegen.",
    quelle: {
      titel:
        "Dölling, Besprechung zu BGH, Beschl. v. 21.1.2026 – 3 StR 546/25, ZJS 6/2026, S. 1334",
      url: "https://www.zjs-online.com/dat/artikel/2026_6_2097.pdf",
      abgerufen: "2026-12-24",
    },
    aufgenommen: "2026-12-24",
  },
  {
    id: "rspr-gutglaeubiger-erwerb-vorweggenommene-erbfolge",
    thema: "rechtsprechung",
    rechtsgebiet: "zivilrecht",
    stichwoerter: [
      "gutgläubiger erwerb",
      "grundstück",
      "vorweggenommene erbfolge",
      "verkehrsgeschäft",
      "§ 892",
      "§ 816",
    ],
    text: "BGH, 18.12.2025 – V ZB 8/25: § 892 Abs. 1 BGB ist nicht ausgeschlossen, wenn die Übertragung eines Grundstücks der vorweggenommenen Erbfolge dient. Es bleibt ein Rechtsgeschäft unter Lebenden; die Erbfolge ist nur Motiv. Ein Verkehrsgeschäft liegt vor, weil Erwerber und Veräußerer verschieden sind. Die Unentgeltlichkeit führt nicht zum Ausschluss, sondern zur Herausgabepflicht nach § 816 Abs. 1 S. 2 BGB. Damit weicht der BGH von der bisher wohl herrschenden Lehre und dem Reichsgericht ab.",
    quelle: {
      titel:
        "Friedrich, Besprechung zu BGH, Beschl. v. 18.12.2025 – V ZB 8/25, ZJS 6/2026, S. 1300",
      url: "https://www.zjs-online.com/dat/artikel/2026_6_2094.pdf",
      abgerufen: "2026-12-24",
    },
    aufgenommen: "2026-12-24",
  },
];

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
