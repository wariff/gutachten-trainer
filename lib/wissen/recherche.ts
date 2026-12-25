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
  {
    id: "rspr-abhandenkommen-duldung-keine-heilung",
    thema: "rechtsprechung",
    rechtsgebiet: "zivilrecht",
    stichwoerter: [
      "abhandenkommen",
      "gutgläubiger erwerb",
      "duldung",
      "besitzmittlungsverhältnis",
      "§ 935",
      "§ 932",
      "§ 868",
    ],
    text: "BGH, 26.6.2026 – V ZR 92/25: Das Abhandenkommen (§ 935 Abs. 1 S. 1 BGB) endet erst, wenn der Eigentümer wieder Besitz an der Sache erlangt. Duldet er nur die entstandene Besitzlage, bleibt der gutgläubige Erwerb gesperrt. Bloßes Dulden hat grundsätzlich keinen Erklärungswert und begründet für sich kein Besitzmittlungsverhältnis (§ 868 BGB), also auch keinen mittelbaren Besitz des Eigentümers. In der Klausur nach Bejahung des Abhandenkommens prüfen, ob die Sache zwischenzeitlich zum Eigentümer zurückgelangt ist.",
    quelle: {
      titel:
        "Ballhausen, Besprechung zu BGH, Urt. v. 26.6.2026 – V ZR 92/25, ZJS 5/2026, S. 1120",
      url: "https://www.zjs-online.com/dat/artikel/2026_5_2081.pdf",
      abgerufen: "2026-12-25",
    },
    aufgenommen: "2026-12-25",
  },
  {
    id: "aufbau-rueckzahlung-kaufpreis-annahmeverzug",
    thema: "pruefungsaufbau",
    rechtsgebiet: "zivilrecht",
    stichwoerter: [
      "annahmeverzug",
      "unmöglichkeit",
      "gegenleistung",
      "preisgefahr",
      "rückzahlung",
      "§ 326",
      "§ 346",
      "§ 300",
    ],
    text: "Geht die Kaufsache nach Zahlung, aber vor Übergabe unter: Rückzahlung über §§ 346 Abs. 1, 326 Abs. 4 BGB prüfen. (1) Gegenleistung entfallen nach § 326 Abs. 1 S. 1 BGB wegen Unmöglichkeit (§ 275 BGB)? (2) Bleibt sie nach § 326 Abs. 2 S. 1 Alt. 2 BGB bestehen? Dort inzident Annahmeverzug (§§ 293 ff. BGB) und fehlendes Vertretenmüssen des Schuldners, wobei § 300 Abs. 1 BGB dessen Haftung auf Vorsatz und grobe Fahrlässigkeit beschränkt. Bleibt die Gegenleistung geschuldet, gibt es nichts zurück. Die Leistungskondiktion wird nach überwiegender Ansicht durch § 326 Abs. 4 BGB verdrängt.",
    quelle: {
      titel:
        "Gsell/Freiwald, Anfängerklausur im Schuldrecht: Zur falschen Zeit am falschen Ort, ZJS 5/2026, S. 1032",
      url: "https://www.zjs-online.com/dat/artikel/2026_5_2076.pdf",
      abgerufen: "2026-12-25",
    },
    aufgenommen: "2026-12-25",
  },
  {
    id: "aufbau-283-pflichtverletzung-nichtleistung",
    thema: "pruefungsaufbau",
    rechtsgebiet: "zivilrecht",
    stichwoerter: [
      "schadensersatz statt der leistung",
      "unmöglichkeit",
      "pflichtverletzung",
      "vertretenmüssen",
      "beweislast",
      "§ 283",
      "§ 280",
    ],
    text: "Beim Schadensersatz nach § 280 Abs. 1, Abs. 3, § 283 BGB liegt nach Gsell/Freiwald die Pflichtverletzung schon darin, dass der Schuldner die versprochene Leistung nicht erbringt. Ob er die Unmöglichkeit herbeigeführt hat, gehört nicht hierher, sondern zum Vertretenmüssen; sonst würden beide Punkte vermengt und die Beweislastumkehr des § 280 Abs. 1 S. 2 BGB unterlaufen. In der Klausur genügt bei der Pflichtverletzung die knappe Feststellung der Nichtleistung wegen § 275 BGB. Das Vertretenmüssen wird widerleglich vermutet; im Annahmeverzug § 300 Abs. 1 BGB beachten.",
    quelle: {
      titel:
        "Gsell/Freiwald, Anfängerklausur im Schuldrecht: Zur falschen Zeit am falschen Ort, ZJS 5/2026, S. 1032",
      url: "https://www.zjs-online.com/dat/artikel/2026_5_2076.pdf",
      abgerufen: "2026-12-25",
    },
    aufgenommen: "2026-12-25",
  },
  {
    id: "rspr-zueignungsabsicht-trophaee-zerstoerung",
    thema: "rechtsprechung",
    rechtsgebiet: "strafrecht",
    stichwoerter: [
      "zueignungsabsicht",
      "aneignungsabsicht",
      "raub",
      "zerstörung",
      "trophäe",
      "§ 249",
      "§ 242",
    ],
    text: "BGH, 8.7.2026 – 3 StR 591/25: Wer eine Sache nur wegnimmt, um sie zu zerstören, wegzuwerfen oder den Eigentümer zu ärgern, handelt ohne Zueignungsabsicht. Anders bei Fans, die Trikots des Gegners als Trophäen erbeuten: Sie wollen die Sachen körperlich besitzen und vorzeigen, ein wirtschaftlicher Nutzen ist nicht nötig. Auch das spätere öffentliche Verbrennen schadet nicht, weil die Täter sich gerade dadurch wie Eigentümer aufführen. In der Klausur fragen, ob der Täter an der Sachherrschaft selbst ein Interesse hat oder von vornherein keines.",
    quelle: {
      titel:
        "BGH, Beschl. v. 8.7.2026 – 3 StR 591/25, HRRS 2026 Nr. 1035",
      url: "https://www.hrr-strafrecht.de/3/25/3-591-25.php",
      abgerufen: "2026-12-25",
    },
    aufgenommen: "2026-12-25",
  },
  {
    id: "rspr-raub-erpressung-versteck-geheimnummer",
    thema: "rechtsprechung",
    rechtsgebiet: "strafrecht",
    stichwoerter: [
      "raub",
      "räuberische erpressung",
      "abgrenzung",
      "geheimnummer",
      "debitkarte",
      "gefährdungsschaden",
      "versteck",
      "§ 249",
      "§ 255",
    ],
    text: "BGH, 5.8.2026 – 3 StR 601/24: Der BGH grenzt nach dem äußeren Erscheinungsbild ab: erzwungenes Dulden der Wegnahme ist Raub (§ 249 StGB), erzwungene Weggabe räuberische Erpressung (§§ 253, 255 StGB). Verrät das Opfer nur das Versteck, ist das noch kein Vermögensnachteil; erst das Ansichnehmen schädigt. Erpresst der Täter dagegen die Geheimnummer zur Karte, die er schon hat, kann ein Gefährdungsschaden vorliegen. Dafür muss mit einem Vermögensverlust ernstlich zu rechnen sein; daran fehlt es, wenn mangels Kontodeckung kein Zugriff auf Guthaben möglich ist.",
    quelle: {
      titel:
        "BGH, Beschl. v. 5.8.2026 – 3 StR 601/24, HRRS 2026 Nr. 1295",
      url: "https://www.hrr-strafrecht.de/3/24/3-601-24.php",
      abgerufen: "2026-12-25",
    },
    aufgenommen: "2026-12-25",
  },
  {
    id: "rspr-bedrohung-konkurrenzen-239a-240",
    thema: "rechtsprechung",
    rechtsgebiet: "strafrecht",
    stichwoerter: [
      "konkurrenzen",
      "bedrohung",
      "erpresserischer menschenraub",
      "nötigung",
      "gesetzeskonkurrenz",
      "tateinheit",
      "§ 241",
      "§ 239a",
      "§ 240",
    ],
    text: "BGH, 5.8.2026 – 3 StR 601/24: Die Bedrohung mit einem Verbrechen (§ 241 Abs. 2 StGB) tritt hinter den erpresserischen Menschenraub (§ 239a StGB) zurück, wenn die Drohung zugleich Tatmittel der Erpressung ist. Verfolgt sie einen anderen Zweck, kann das anders sein. Von der Nötigung (§ 240 StGB) wird § 241 Abs. 2 StGB seit der Neufassung von 2021 dagegen nicht mehr verdrängt; hier sprechen laut BGH die höhere Strafobergrenze und die verschiedenen Rechtsgüter für Tateinheit.",
    quelle: {
      titel:
        "BGH, Beschl. v. 5.8.2026 – 3 StR 601/24, HRRS 2026 Nr. 1295",
      url: "https://www.hrr-strafrecht.de/3/24/3-601-24.php",
      abgerufen: "2026-12-25",
    },
    aufgenommen: "2026-12-25",
  },
  {
    id: "rspr-angriff-rettungskraefte-hilfsbeduerftiger",
    thema: "rechtsprechung",
    rechtsgebiet: "strafrecht",
    stichwoerter: [
      "tätlicher angriff",
      "rettungskräfte",
      "hilfeleistende",
      "tauglicher täter",
      "teleologische reduktion",
      "§ 115",
      "§ 114",
    ],
    text: "BGH, 1.9.2026 – 3 StR 333/26: Auch der Hilfsbedürftige selbst kann Täter des § 115 Abs. 3 S. 2 StGB sein, wenn er sich tätlich gegen Rettungskräfte wehrt. Das gilt auch, wenn er die Notlage selbst verursacht hat und die Behandlung ablehnt. Eine im Schrifttum vertretene teleologische Reduktion lehnt der BGH ab: Wortlaut, Entstehungsgeschichte und Zweck sprechen dagegen, denn die Norm schützt neben den Verunglückten auch die Helfer und den ungestörten Einsatz.",
    quelle: {
      titel:
        "BGH, Beschl. v. 1.9.2026 – 3 StR 333/26, HRRS 2026 Nr. 1289",
      url: "https://www.hrr-strafrecht.de/3/26/3-333-26.php",
      abgerufen: "2026-12-25",
    },
    aufgenommen: "2026-12-25",
  },
  {
    id: "rspr-noetigung-gewalt-transparent-bahngleis",
    thema: "rechtsprechung",
    rechtsgebiet: "strafrecht",
    stichwoerter: [
      "nötigung",
      "gewaltbegriff",
      "gewalt",
      "sitzblockade",
      "zweite-reihe-rechtsprechung",
      "körperlicher zwang",
      "§ 240",
    ],
    text: "BayObLG, 17.9.2025 – 201 StRR 59/25: Gewalt (§ 240 Abs. 1 StGB) verlangt eine körperlich vermittelte Zwangswirkung; geringer Kraftaufwand des Täters reicht, rein psychischer Zwang nicht. Ein über das Gleis gespanntes Transparent kann genügen, wenn der Lokführer nicht sieht, was dahinter liegt, und nicht mehr rechtzeitig halten kann. Schneider/Beckmann Petey widersprechen: Das leichte Transparent sei keine physische Barriere, und die Angst des Lokführers wirke nur psychisch, solange keine körperliche Angstreaktion festgestellt ist.",
    quelle: {
      titel:
        "Schneider/Beckmann Petey, Besprechung zu BayObLG, Beschl. v. 17.9.2025 – 201 StRR 59/25, ZJS 5/2026, S. 1139",
      url: "https://www.zjs-online.com/dat/artikel/2026_5_2083.pdf",
      abgerufen: "2026-12-25",
    },
    aufgenommen: "2026-12-25",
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
