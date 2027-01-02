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
  {
    id: "rspr-ruecktritt-auslegung-widerruf-anfechtung",
    thema: "rechtsprechung",
    rechtsgebiet: "zivilrecht",
    stichwoerter: [
      "rücktritt",
      "rücktrittserklärung",
      "widerruf",
      "anfechtung",
      "auslegung",
      "empfängerhorizont",
      "gestaltungsrecht",
      "§ 349",
      "§ 133",
    ],
    text: "BGH, 11.2.2026 – VIII ZR 37/24: Erklärt der Käufer ausdrücklich nur Anfechtung und Widerruf, kann darin durch Auslegung (§ 133 BGB) auch ein Rücktritt (§ 349 BGB) liegen, selbst wenn ein Rechtsanwalt die Erklärung abgegeben hat. Das Wort Rücktritt muss nicht fallen. Entscheidend ist, wie der Empfänger die Erklärung verstehen musste: Wer Rückzahlung gegen Rückgabe der Sache verlangt, will den Vertrag erkennbar unter jedem rechtlichen Gesichtspunkt rückabwickeln. In der Klausur nach einem verfristeten Widerruf deshalb den Rücktritt weiterprüfen.",
    quelle: {
      titel:
        "Willems, Besprechung zu BGH, Urt. v. 11.2.2026 – VIII ZR 37/24, ZJS 4/2026, S. 889",
      url: "https://www.zjs-online.com/dat/artikel/2026_4_2064.pdf",
      abgerufen: "2026-12-28",
    },
    aufgenommen: "2026-12-28",
  },
  {
    id: "rspr-wucheraehnliches-geschaeft-vertragliche-leistung",
    thema: "rechtsprechung",
    rechtsgebiet: "zivilrecht",
    stichwoerter: [
      "wucher",
      "wucherähnliches geschäft",
      "sittenwidrigkeit",
      "auffälliges missverhältnis",
      "sachmangel",
      "gewährleistung",
      "§ 138",
      "§ 434",
    ],
    text: "BGH, 11.2.2026 – VIII ZR 37/24: Für das auffällige Missverhältnis beim wucherähnlichen Geschäft (§ 138 Abs. 1 BGB) sind die vertraglich geschuldeten Leistungen zu vergleichen, nicht die später erbrachten. Ist die gelieferte Sache nur deshalb zu wenig wert, weil sie mangelhaft ist, bleibt der Vertrag wirksam; es gilt das Gewährleistungsrecht (§§ 434, 437 BGB). Beim Rücktritt wegen eines Mangels ist § 138 BGB vorab zu prüfen, weil der Rücktritt einen wirksamen Kaufvertrag voraussetzt.",
    quelle: {
      titel:
        "Willems, Besprechung zu BGH, Urt. v. 11.2.2026 – VIII ZR 37/24, ZJS 4/2026, S. 889",
      url: "https://www.zjs-online.com/dat/artikel/2026_4_2064.pdf",
      abgerufen: "2026-12-28",
    },
    aufgenommen: "2026-12-28",
  },
  {
    id: "aufbau-892-zeitpunkt-kenntnis-widerspruch",
    thema: "pruefungsaufbau",
    rechtsgebiet: "zivilrecht",
    stichwoerter: [
      "gutgläubiger erwerb",
      "grundstück",
      "widerspruch",
      "grundbuch",
      "positive kenntnis",
      "antragstellung",
      "§ 892",
      "§ 899",
    ],
    text: "Gutgläubiger Grundstückserwerb (§§ 873, 925, 892 BGB): Kenntnis und Widerspruch getrennt prüfen. Es schadet nur positive Kenntnis. Maßgeblich ist grundsätzlich die Vollendung des Erwerbs; fehlt nur noch die Eintragung, verlegt § 892 Abs. 2 BGB den Zeitpunkt auf den Eintragungsantrag vor. Für den Widerspruch (§ 899 BGB) gilt das nach h.M. auch nicht analog, weil er objektiv und unabhängig von der Kenntnis wirkt. Ein vor der Umschreibung eingetragener Widerspruch hindert den Erwerb daher grundsätzlich, auch wenn er erst nach dem Antrag kam.",
    quelle: {
      titel:
        "Paulus, Anfängerklausur Immobiliarsachenrecht: Immobilieninvestment richtig gemacht – oder doch nicht?, ZJS 4/2026, S. 783",
      url: "https://www.zjs-online.com/dat/artikel/2026_4_2058.pdf",
      abgerufen: "2026-12-28",
    },
    aufgenommen: "2026-12-28",
  },
  {
    id: "aufbau-vormerkung-gutglaeubiger-ersterwerb-widerspruch",
    thema: "pruefungsaufbau",
    rechtsgebiet: "zivilrecht",
    stichwoerter: [
      "vormerkung",
      "auflassungsvormerkung",
      "gutgläubiger ersterwerb",
      "widerspruch",
      "§ 883",
      "§ 885",
      "§ 893",
    ],
    text: "Vormerkung vom Nichtberechtigten: Der Ersterwerb setzt gesicherten Anspruch (§ 883 Abs. 1 BGB), Bewilligung oder einstweilige Verfügung (§ 885 BGB), Eintragung und Verfügungsbefugnis voraus. Fehlt die Verfügungsbefugnis, ist gutgläubiger Erwerb möglich, nach Paulus über § 893 Alt. 2 BGB mit § 892 BGB, nach a.A. über § 892 BGB analog. Wer die Vormerkung so erworben hat, wird nach h.M. auch durch einen später eingetragenen Widerspruch nicht mehr am Eigentumserwerb gehindert; die Gegenansicht verweist darauf, dass § 883 BGB diesen Fall nicht regelt. Beides ist vertretbar.",
    quelle: {
      titel:
        "Paulus, Anfängerklausur Immobiliarsachenrecht: Immobilieninvestment richtig gemacht – oder doch nicht?, ZJS 4/2026, S. 783",
      url: "https://www.zjs-online.com/dat/artikel/2026_4_2058.pdf",
      abgerufen: "2026-12-28",
    },
    aufgenommen: "2026-12-28",
  },
  {
    id: "rspr-raub-finalzusammenhang-schwere-misshandlung",
    thema: "rechtsprechung",
    rechtsgebiet: "strafrecht",
    stichwoerter: [
      "finalzusammenhang",
      "raub",
      "schwere körperliche misshandlung",
      "bei der tat",
      "konkludente drohung",
      "besonders schwerer raub",
      "§ 249",
      "§ 250",
    ],
    text: "BGH, 23.1.2025 – 6 StR 569/24: Fasst der Täter den Wegnahmeentschluss erst nach der Gewalt, fehlt der Finalzusammenhang des § 249 Abs. 1 StGB. Raub kommt aber in Betracht, wenn er danach zumindest schlüssig mit erneuter Gewalt droht, um wegzunehmen; bloßes Ausnutzen der Angst genügt nicht. § 250 Abs. 2 Nr. 3 lit. a StGB scheidet dann aus: Die schwere Misshandlung geschieht nur dann bei der Tat, wenn sie der Duldung der Wegnahme oder zumindest der Beutesicherung dient. Ein enger zeitlicher Zusammenhang reicht nicht.",
    quelle: {
      titel:
        "Kuhli/Sietas, Besprechung zu BGH, Beschl. v. 23.1.2025 – 6 StR 569/24, ZJS 4/2026, S. 925",
      url: "https://www.zjs-online.com/dat/artikel/2026_4_2067.pdf",
      abgerufen: "2026-12-28",
    },
    aufgenommen: "2026-12-28",
  },
  {
    id: "rspr-versammlungsfreiheit-blockade-gegendemonstration",
    thema: "rechtsprechung",
    rechtsgebiet: "oeffentliches-recht",
    stichwoerter: [
      "versammlungsfreiheit",
      "blockade",
      "sitzblockade",
      "gegendemonstration",
      "verhinderungsblockade",
      "schutzbereich",
      "art. 8",
    ],
    text: "BVerfG, 1.10.2025 – 1 BvR 2428/20: Eine blockierende Gegendemonstration fällt in den Schutzbereich des Art. 8 Abs. 1 GG, wenn sie über die bloße Ablehnung der gestörten Meinung hinaus eigenständig zur öffentlichen Meinungsbildung beiträgt. Auf eine Gewichtung gegenüber dem Störungselement kommt es nicht an. Zielt die Zusammenkunft allein auf die Störung der anderen Versammlung und nicht zugleich auf einen Beitrag zur Meinungsbildung, ist sie keine Versammlung. Offen ließ das Gericht den Fall, dass sich die Meinungsäußerung in der Blockade selbst erschöpft.",
    quelle: {
      titel:
        "Ohler/Benk, Besprechung zu BVerfG, Beschl. v. 1.10.2025 – 1 BvR 2428/20, ZJS 4/2026, S. 910",
      url: "https://www.zjs-online.com/dat/artikel/2026_4_2066.pdf",
      abgerufen: "2026-12-28",
    },
    aufgenommen: "2026-12-28",
  },
  {
    id: "rspr-zitiergebot-vorhersehbarkeit",
    thema: "rechtsprechung",
    rechtsgebiet: "oeffentliches-recht",
    stichwoerter: [
      "zitiergebot",
      "schranken-schranken",
      "grundrechtseingriff",
      "vorhersehbarkeit",
      "warnfunktion",
      "art. 19",
    ],
    text: "BVerfG, 1.10.2025 – 1 BvR 2428/20: Das Zitiergebot (Art. 19 Abs. 1 S. 2 GG) gilt jedenfalls nur für Grundrechtseinschränkungen, die der Gesetzgeber vorhergesehen hat oder die für ihn hinreichend vorhersehbar waren. Maßstab ist, was ein sorgfältiger Gesetzgeber aus damaliger Sicht realistischerweise erkennen konnte. Das ergänzt die bisherigen Ausnahmen, etwa für vorkonstitutionelle Gesetze und bloß wiederholte Eingriffe. Ohler/Benk kritisieren, dass vom Zitiergebot bei großzügiger Handhabung kaum noch etwas übrig bleibe.",
    quelle: {
      titel:
        "Ohler/Benk, Besprechung zu BVerfG, Beschl. v. 1.10.2025 – 1 BvR 2428/20, ZJS 4/2026, S. 910",
      url: "https://www.zjs-online.com/dat/artikel/2026_4_2066.pdf",
      abgerufen: "2026-12-28",
    },
    aufgenommen: "2026-12-28",
  },
  {
    id: "aufbau-mittelbare-drittwirkung-zivilrecht",
    thema: "pruefungsaufbau",
    rechtsgebiet: "oeffentliches-recht",
    stichwoerter: [
      "mittelbare drittwirkung",
      "ausstrahlungswirkung",
      "grundrechte",
      "generalklausel",
      "abwägung",
      "privatrecht",
      "lüth",
      "§ 242",
      "§ 826",
    ],
    text: "Mittelbare Drittwirkung im zivilrechtlichen Gutachten: Grundrechte binden nach Art. 1 Abs. 3 GG den Staat, wirken unter Privaten aber bei Auslegung und Anwendung des Privatrechts. Schaaf schlägt vor: (1) Norm und auslegungsbedürftiges Merkmal benennen, z. B. die guten Sitten (§§ 138, 826 BGB) oder Treu und Glauben (§ 242 BGB); (2) Schutzbereiche für beide Seiten prüfen; (3) wechselseitige Beeinträchtigung feststellen; (4) abwägen. Ein festes Schema gibt es nicht. Je unbestimmter das Merkmal, desto stärker wirken die Grundrechte.",
    quelle: {
      titel:
        "Schaaf, Die Wirkung der Grundrechte auf Privatrechtsverhältnisse, ZJS 4/2026, S. 742",
      url: "https://www.zjs-online.com/dat/artikel/2026_4_2055.pdf",
      abgerufen: "2026-12-28",
    },
    aufgenommen: "2026-12-28",
  },
  {
    id: "rspr-fehlgeschlagener-versuch-drohmittel-vorstellungsbild",
    thema: "rechtsprechung",
    rechtsgebiet: "strafrecht",
    stichwoerter: [
      "fehlgeschlagener versuch",
      "fehlschlag",
      "rücktritt",
      "rücktrittshorizont",
      "unbeendeter versuch",
      "räuberische erpressung",
      "bedrohung",
      "§ 24",
      "§ 241",
    ],
    text: "BGH, 17.9.2026 – 3 StR 183/26: Vor dem Rücktritt (§ 24 Abs. 1 S. 1 StGB) den Fehlschlag prüfen. Er liegt schon vor, wenn der Täter nach der letzten Ausführungshandlung glaubt, die Tat mit den verfügbaren Mitteln nicht mehr vollenden zu können, auch wenn das objektiv falsch ist. Dass er mit dem Messer hätte zustechen können, ist unerheblich, wenn er es nur als Drohmittel einsetzen wollte und Gewalt nie erwog. Gelingt der Rücktritt von der versuchten räuberischen Erpressung, bleibt eine vollendete Bedrohung (§ 241 StGB) strafbar.",
    quelle: {
      titel:
        "BGH, Urt. v. 17.9.2026 – 3 StR 183/26, HRRS 2026 Nr. 1169",
      url: "https://www.hrr-strafrecht.de/3/26/3-183-26.php",
      abgerufen: "2026-12-30",
    },
    aufgenommen: "2026-12-30",
  },
  {
    id: "rspr-ruecktritt-tatbestandsbezogen-betrugsversuch",
    thema: "rechtsprechung",
    rechtsgebiet: "strafrecht",
    stichwoerter: [
      "tatbestandsbezogenheit",
      "rücktritt",
      "tatplanwechsel",
      "aufgabe der tat",
      "betrugsversuch",
      "rücktrittshorizont",
      "§ 24",
      "§ 263",
    ],
    text: "BGH, 25.8.2026 – 4 StR 209/26: Der Rücktritt nach § 24 Abs. 1 StGB wird für jeden Tatbestand gesondert geprüft. Der Täter muss nicht sein ganzes kriminelles Vorhaben aufgeben. Entreißt er dem Kaufinteressenten das Geld, statt es wie geplant durch Täuschung zu erlangen, schließt das einen Rücktritt vom versuchten Betrug daher nicht aus. Nötig bleibt die Feststellung, ob er nach der letzten Ausführungshandlung die Vollendung des Betrugs noch für möglich hielt.",
    quelle: {
      titel:
        "BGH, Beschl. v. 25.8.2026 – 4 StR 209/26, HRRS 2026 Nr. 1189",
      url: "https://www.hrr-strafrecht.de/4/26/4-209-26.php",
      abgerufen: "2026-12-30",
    },
    aufgenommen: "2026-12-30",
  },
  {
    id: "rspr-probefahrt-betrug-verdraengt-unterschlagung",
    thema: "rechtsprechung",
    rechtsgebiet: "strafrecht",
    stichwoerter: [
      "probefahrt",
      "unterschlagung",
      "subsidiaritätsklausel",
      "rückgabewille",
      "konkurrenzen",
      "zweitzueignung",
      "§ 246",
      "§ 263",
    ],
    text: "BGH, 25.8.2026 – 4 StR 209/26: Erlangt der Täter ein Auto, indem er bei der Probefahrt über seinen Rückgabewillen täuscht, ist das Betrug (§ 263 Abs. 1 StGB). Der spätere Weiterverkauf erfüllt zwar § 246 Abs. 2 StGB, tritt aber hinter dem Betrug zurück. Das folgt nicht aus der Subsidiaritätsklausel des § 246 Abs. 1 StGB: Sie gilt auch für Abs. 2, verlangt aber eine andere Vorschrift mit schwererer Strafe, und § 263 Abs. 1 StGB hat denselben Strafrahmen.",
    quelle: {
      titel:
        "BGH, Beschl. v. 25.8.2026 – 4 StR 209/26, HRRS 2026 Nr. 1189",
      url: "https://www.hrr-strafrecht.de/4/26/4-209-26.php",
      abgerufen: "2026-12-30",
    },
    aufgenommen: "2026-12-30",
  },
  {
    id: "rspr-mittaeterschaft-exzess-spontane-wegnahme",
    thema: "rechtsprechung",
    rechtsgebiet: "strafrecht",
    stichwoerter: [
      "sukzessive mittäterschaft",
      "mittäterexzess",
      "mittäterschaft",
      "gemeinsamer tatentschluss",
      "billigung",
      "beendigung",
      "§ 25",
      "§ 249",
    ],
    text: "BGH, 21.5.2026 – 2 StR 665/25: Wer eine fremde Tat nur kennt und billigt, ist nicht Mittäter (§ 25 Abs. 2 StGB) und noch nicht einmal Gehilfe. Wollten die Beteiligten mit Schlägen nur Informationen erzwingen und nimmt einer dem Opfer spontan Sachen weg, ist das eine wesentliche Abweichung vom Tatplan und keine bloße Variante seiner Ausführung. Sukzessive Mittäterschaft verlangt, dass der Hinzutretende vor Beendigung der Tat selbst eingreift. Hat der andere die Beute bereits gesichert, ist es dafür zu spät.",
    quelle: {
      titel:
        "BGH, Beschl. v. 21.5.2026 – 2 StR 665/25, HRRS 2026 Nr. 1160",
      url: "https://www.hrr-strafrecht.de/2/25/2-665-25.php",
      abgerufen: "2026-12-30",
    },
    aufgenommen: "2026-12-30",
  },
  {
    id: "rspr-scheinwaffe-offenkundig-ungefaehrlich",
    thema: "rechtsprechung",
    rechtsgebiet: "strafrecht",
    stichwoerter: [
      "scheinwaffe",
      "spielzeugpistole",
      "schwerer raub",
      "objektiver betrachter",
      "täuschung",
      "§ 250",
    ],
    text: "BGH, 23.9.2026 – 4 StR 238/26: Als Drohmittel im Sinne des § 250 Abs. 1 Nr. 1 lit. b StGB scheidet ein Gegenstand aus, wenn seine Ungefährlichkeit schon äußerlich offenkundig ist und die Drohung nur wegen täuschender Erklärungen des Täters wirkt. Maßstab ist ein objektiver Betrachter, nicht was das Opfer im Einzelfall erkennen konnte. Bei einer Spielzeugpistole mit rotem Plastikteil im Lauf kommt es deshalb auf das genaue Aussehen an. Zu prüfen ist auch, ob sie als gefährliches Schlagwerkzeug erscheinen konnte.",
    quelle: {
      titel:
        "BGH, Beschl. v. 23.9.2026 – 4 StR 238/26, HRRS 2026 Nr. 1304",
      url: "https://www.hrr-strafrecht.de/4/26/4-238-26.php",
      abgerufen: "2026-12-30",
    },
    aufgenommen: "2026-12-30",
  },
  {
    id: "rspr-niedrige-beweggruende-sieger-vom-platz",
    thema: "rechtsprechung",
    rechtsgebiet: "strafrecht",
    stichwoerter: [
      "niedrige beweggründe",
      "mord",
      "mordmerkmale",
      "selbstjustiz",
      "machtdemonstration",
      "§ 211",
    ],
    text: "BGH, 20.10.2026 – 5 StR 433/26: Niedrige Beweggründe (§ 211 Abs. 2 StGB) liegen regelmäßig vor, wenn der Täter tötet, um das Opfer zu bestrafen, Macht zu demonstrieren oder Selbstjustiz zu üben. Dasselbe gilt, wenn er als Sieger vom Platz gehen und nicht als Verlierer einer Auseinandersetzung gelten will. Die Ansicht des Landgerichts, das sei nur ein typisches Totschlagsmotiv, hat der BGH in einem Hinweis zurückgewiesen.",
    quelle: {
      titel:
        "BGH, Beschl. v. 20.10.2026 – 5 StR 433/26, HRRS 2026 Nr. 1333",
      url: "https://www.hrr-strafrecht.de/5/26/5-433-26.php",
      abgerufen: "2026-12-30",
    },
    aufgenommen: "2026-12-30",
  },
  {
    id: "aufbau-auslegung-willenserklaerung-reihenfolge-zugang",
    thema: "pruefungsaufbau",
    rechtsgebiet: "zivilrecht",
    stichwoerter: [
      "falsa demonstratio",
      "auslegung",
      "willenserklärung",
      "empfängerhorizont",
      "zugang",
      "machtbereich",
      "briefkasten",
      "§ 133",
      "§ 157",
      "§ 130",
    ],
    text: "Empfangsbedürftige Willenserklärung in dieser Reihenfolge auslegen: (1) Haben beide dasselbe gemeint oder hat der Empfänger den wahren Willen erkannt, gilt das Gewollte, auch bei falscher Bezeichnung (§ 133 BGB). (2) Sonst entscheidet der objektive Empfängerhorizont (§§ 133, 157 BGB) samt Vorgeschichte und Wissen des konkreten Empfängers. (3) Erst danach an die Anfechtung nach § 119 Abs. 1 BGB denken. Zugang (§ 130 Abs. 1 S. 1 BGB): tatsächliche Kenntnis oder Machtbereich und Kenntnisnahme unter normalen Umständen zu erwarten.",
    quelle: {
      titel:
        "Heil, Die Auslegung von empfangsbedürftigen Willenserklärungen bei Nutzung von Empfangsvorrichtungen, ZJS 4/2026, S. 724",
      url: "https://www.zjs-online.com/dat/artikel/2026_4_2054.pdf",
      abgerufen: "2026-12-30",
    },
    aufgenommen: "2026-12-30",
  },
  {
    id: "aufbau-religionsfreiheit-verfassungsimmanente-schranken",
    thema: "pruefungsaufbau",
    rechtsgebiet: "oeffentliches-recht",
    stichwoerter: [
      "religionsfreiheit",
      "glaubensfreiheit",
      "verfassungsimmanente schranken",
      "vorbehaltlose grundrechte",
      "kollidierendes verfassungsrecht",
      "forum externum",
      "art. 4",
      "art. 140",
    ],
    text: "Religionsfreiheit (Art. 4 Abs. 1, Abs. 2 GG): einheitlicher Schutzbereich, der auch das Werben für den eigenen Glauben umfasst. Bei den Schranken den Streit ansprechen, ob Art. 140 GG mit Art. 136 Abs. 1 WRV einen einfachen Gesetzesvorbehalt enthält. Das BVerfG lehnt das ab, die Gegenansicht ist vertretbar. Dann bleiben verfassungsimmanente Schranken: Das Schutzgut muss an eine Bestimmung des GG angeknüpft werden, ein bloßer Gemeinwohlbelang genügt nicht. Zusätzlich ist eine gesetzliche Eingriffsgrundlage nötig.",
    quelle: {
      titel:
        "Engelbrecht, Anfängerhausarbeit Grundrechte: Missionar am Steuer, ZJS 4/2026, S. 815",
      url: "https://www.zjs-online.com/dat/artikel/2026_4_2060.pdf",
      abgerufen: "2026-12-30",
    },
    aufgenommen: "2026-12-30",
  },
  {
    id: "rspr-notwehrprovokation-zusammenhang-dauer",
    thema: "rechtsprechung",
    rechtsgebiet: "strafrecht",
    stichwoerter: [
      "notwehrprovokation",
      "notwehr",
      "notwehreinschränkung",
      "gebotenheit",
      "schutzwehr",
      "trutzwehr",
      "messereinsatz",
      "§ 32",
    ],
    text: "BGH, 15.7.2026 – 5 StR 255/26: Eine Provokation schränkt die Notwehr (§ 32 StGB) nur ein, wenn das Vorverhalten rechtswidrig oder zumindest sozialethisch zu missbilligen war, in engem zeitlichen, räumlichen und motivationalen Zusammenhang mit dem Angriff steht und dieser als adäquate, voraussehbare Folge erscheint. Dann gilt: ausweichen, Schutzwehr, erst zuletzt lebensgefährliche Trutzwehr. Je schwerer die Provokation, desto strenger. Die Pflicht zur Zurückhaltung nimmt ab, je länger der Provokateur den Angriff hinnimmt oder zurückweicht. Die Absichtsprovokation ist gesondert zu behandeln.",
    quelle: {
      titel:
        "BGH, Beschl. v. 15.7.2026 – 5 StR 255/26, HRRS 2026 Nr. 1110",
      url: "https://www.hrr-strafrecht.de/5/26/5-255-26.php",
      abgerufen: "2027-01-01",
    },
    aufgenommen: "2027-01-01",
  },
  {
    id: "rspr-fehlschlag-ausserhalb-tatbestand-liegendes-ziel",
    thema: "rechtsprechung",
    rechtsgebiet: "strafrecht",
    stichwoerter: [
      "außertatbestandliches ziel",
      "fehlgeschlagener versuch",
      "rücktritt",
      "mordversuch",
      "zwecklosigkeit",
      "§ 24",
      "§ 211",
    ],
    text: "BGH, 7.7.2026 – 6 StR 253/26: Ob ein Versuch fehlgeschlagen ist, wird für jedes Delikt gesondert und nur anhand seines Tatbestands geprüft. Kann der Täter ein außerhalb liegendes Ziel nicht mehr erreichen, etwa den erzwungenen Geschlechtsverkehr, ist der Mordversuch (§§ 211, 22 StGB) deshalb noch nicht fehlgeschlagen. Auch dass weitere Angriffe aus seiner Sicht sinnlos geworden sind, genügt nicht. Ein freiwilliger Rücktritt vom unbeendeten Tötungsversuch bleibt möglich und muss geprüft werden.",
    quelle: {
      titel:
        "BGH, Beschl. v. 7.7.2026 – 6 StR 253/26, HRRS 2026 Nr. 1089",
      url: "https://www.hrr-strafrecht.de/6/26/6-253-26.php",
      abgerufen: "2027-01-01",
    },
    aufgenommen: "2027-01-01",
  },
  {
    id: "rspr-verdeckungsabsicht-bedingter-toetungsvorsatz",
    thema: "rechtsprechung",
    rechtsgebiet: "strafrecht",
    stichwoerter: [
      "verdeckungsabsicht",
      "bedingter tötungsvorsatz",
      "mordmerkmale",
      "heimtücke",
      "ausnutzungsbewusstsein",
      "brandstiftung",
      "§ 211",
    ],
    text: "BGH, 11.8.2026 – 7 StR 29/26: Verdeckungsabsicht (§ 211 Abs. 2 StGB) ist auch mit bedingtem Tötungsvorsatz möglich, wenn der Täter glaubt, schon die Tathandlung verhindere die Aufdeckung, unabhängig vom Tod des Opfers. Meint er dagegen, nur der Tod könne die Vortat verdecken, schließen sich beide aus. In der Klausur daher klären, von wem er die Aufdeckung befürchtet: nur von Dritten oder auch vom Opfer selbst. Für das Ausnutzungsbewusstsein bei der Heimtücke muss es ihm nicht gerade auf die Arglosigkeit ankommen.",
    quelle: {
      titel:
        "BGH, Beschl. v. 11.8.2026 – 7 StR 29/26, HRRS 2026 Nr. 1100",
      url: "https://www.hrr-strafrecht.de/7/26/7-str-29-26.php",
      abgerufen: "2027-01-01",
    },
    aufgenommen: "2027-01-01",
  },
  {
    id: "rspr-ruecktritt-mehrere-beteiligte-zweifelssatz",
    thema: "rechtsprechung",
    rechtsgebiet: "strafrecht",
    stichwoerter: [
      "rücktritt mehrerer",
      "mehrere beteiligte",
      "einvernehmliches nichtweiterhandeln",
      "zweifelssatz",
      "freiwilligkeit",
      "unbeendeter versuch",
      "§ 24",
    ],
    text: "BGH, 28.10.2026 – 6 StR 561/25: Bei mehreren Beteiligten (§ 24 Abs. 2 S. 1 StGB) kann es für die Verhinderung der Tat genügen, dass alle beim unbeendeten Versuch einvernehmlich nicht weiterhandeln, obwohl sie den Erfolg noch herbeiführen könnten. Nach einem Fehlschlag ist der Rücktritt in allen Varianten ausgeschlossen. Der Zweifelssatz greift erst, wenn nach Würdigung aller Umstände offen bleibt, ob die Aufgabe freiwillig war. Bloß ungeklärte Gründe für den Abbruch reichen nicht, wenn andere Indizien unerörtert bleiben.",
    quelle: {
      titel:
        "BGH, Urt. v. 28.10.2026 – 6 StR 561/25, HRRS 2026 Nr. 1321",
      url: "https://www.hrr-strafrecht.de/6/25/6-561-25-1.php",
      abgerufen: "2027-01-01",
    },
    aufgenommen: "2027-01-01",
  },
  {
    id: "aufbau-teilruecktritt-verbrauchsgueterkauf-frist",
    thema: "pruefungsaufbau",
    rechtsgebiet: "zivilrecht",
    stichwoerter: [
      "teilrücktritt",
      "verbrauchsgüterkauf",
      "nachfrist",
      "nacherfüllung",
      "verweigerung",
      "teilbarkeit",
      "§ 323",
      "§ 475d",
      "§ 437",
    ],
    text: "Teilrücktritt beim Verbrauchsgüterkauf: (1) Mangel bei Gefahrübergang; es genügt, dass seine Ursache schon angelegt war. (2) Leistung teilbar und Teile sollen nicht miteinander stehen und fallen (vgl. § 323 Abs. 5 S. 1 BGB). (3) Nach § 475d Abs. 1 Nr. 1 BGB muss eine angemessene Frist nur abgelaufen, nicht ausdrücklich gesetzt sein. Bei § 475d Abs. 1 Nr. 4 BGB reicht schon das Bestreiten des Mangels als Verweigerung, anders als bei § 323 Abs. 2 Nr. 1 BGB. (4) Mangel nicht unerheblich (§ 323 Abs. 5 S. 2 BGB). (5) Erklärung (§ 349 BGB).",
    quelle: {
      titel:
        "Schmitz/Hartung/Kutz, Anfängerhausarbeit: Energiewende im Privathaushalt, ZJS 4/2026, S. 796",
      url: "https://www.zjs-online.com/dat/artikel/2026_4_2059.pdf",
      abgerufen: "2027-01-01",
    },
    aufgenommen: "2027-01-01",
  },
  {
    id: "aufbau-mangelbedingter-nutzungsausfall-schadensart",
    thema: "pruefungsaufbau",
    rechtsgebiet: "zivilrecht",
    stichwoerter: [
      "nutzungsausfall",
      "schadensersatz neben der leistung",
      "schadensersatz statt der leistung",
      "verzögerungsschaden",
      "mahnung",
      "mangel",
      "§ 280",
      "§ 281",
      "§ 286",
    ],
    text: "Nutzungsausfall wegen eines Mangels: Zuerst fragen, ob der Schaden entfiele, wenn im letztmöglichen Zeitpunkt noch geleistet würde. Wenn ja, Schadensersatz statt der Leistung (§ 281 BGB); wenn nein, neben der Leistung. Dann den Streit ansprechen, ob § 286 BGB mit Mahnung nötig ist. Rechtsprechung und h.M. wenden nur § 280 Abs. 1 BGB an, weil der Käufer einen verborgenen Mangel nicht sofort anmahnen kann. Dagegen wird eingewandt, dass der Verkäufer, der gar nicht liefert, sonst milder haftet als der, der mangelhaft liefert.",
    quelle: {
      titel:
        "Schmitz/Hartung/Kutz, Anfängerhausarbeit: Energiewende im Privathaushalt, ZJS 4/2026, S. 796",
      url: "https://www.zjs-online.com/dat/artikel/2026_4_2059.pdf",
      abgerufen: "2027-01-01",
    },
    aufgenommen: "2027-01-01",
  },
  {
    id: "klausur-verhaeltnismaessigkeit-erforderlichkeit-gleich-geeignet",
    thema: "klausurtechnik",
    rechtsgebiet: "oeffentliches-recht",
    stichwoerter: [
      "erforderlichkeit",
      "verhältnismäßigkeit",
      "milderes mittel",
      "gleich geeignet",
      "einschätzungsprärogative",
      "legitimes ziel",
      "berufsfreiheit",
      "art. 12",
    ],
    text: "Verhältnismäßigkeit: Die legitimen Ziele genau benennen und für jede Regelung trennen, denn jede weitere Stufe knüpft daran an. Geeignet ist schon, was das Ziel fördert. Bei der Erforderlichkeit immer nach einem milderen und gleich geeigneten Mittel fragen. Wer nur nach einem milderen Mittel sucht, macht nach Marsch/Kraffert/Schreiner einen schweren Fehler, weil bloßes Untätigbleiben stets milder wäre. Der Gesetzgeber hat bei Eignung und Erforderlichkeit einen Einschätzungsspielraum. Die Angemessenheit für jedes Ziel gesondert abwägen.",
    quelle: {
      titel:
        "Marsch/Kraffert/Schreiner, Examensklausur im Verfassungs- und Unionsrecht: Verbot der Vermietung von E-Scootern, ZJS 6/2026, S. 1254",
      url: "https://www.zjs-online.com/dat/artikel/2026_6_2092.pdf",
      abgerufen: "2027-01-01",
    },
    aufgenommen: "2027-01-01",
  },
  {
    id: "aufbau-gesetzgebungskompetenz-in-grundrechtspruefung",
    thema: "pruefungsaufbau",
    rechtsgebiet: "oeffentliches-recht",
    stichwoerter: [
      "gesetzgebungskompetenz",
      "formelle verfassungsmäßigkeit",
      "elfes",
      "konkurrierende gesetzgebung",
      "sperrwirkung",
      "allgemeine handlungsfreiheit",
      "art. 72",
      "art. 2",
    ],
    text: "Wird nach der Vereinbarkeit eines Gesetzes mit Grundrechten gefragt, gehört die formelle Verfassungsmäßigkeit in die Rechtfertigung des Eingriffs: Auch ein Kompetenzfehler führt zur Grundrechtsverletzung. Bei Landesgesetzen nicht nur fragen, ob ein Titel der konkurrierenden Gesetzgebung besteht, sondern ob der Bund davon abschließend Gebrauch gemacht hat (Art. 72 Abs. 1 GG); auch Bundesverordnungen sperren. Art. 2 Abs. 1 GG tritt nur für Personen zurück, für die das speziellere Grundrecht persönlich eröffnet ist.",
    quelle: {
      titel:
        "Marsch/Kraffert/Schreiner, Examensklausur im Verfassungs- und Unionsrecht: Verbot der Vermietung von E-Scootern, ZJS 6/2026, S. 1254",
      url: "https://www.zjs-online.com/dat/artikel/2026_6_2092.pdf",
      abgerufen: "2027-01-01",
    },
    aufgenommen: "2027-01-01",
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
