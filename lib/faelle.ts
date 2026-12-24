export type Fall = {
  id: string;
  titel: string;
  rechtsgebiet: string;
  sachverhalt: string;
  fallfrage: string;
  /** Nur für die KI – wird dem Nutzer nie angezeigt. */
  loesungsskizze: string;
};

export const FAELLE: Fall[] = [
  {
    id: "bgb-kaufvertrag-fahrrad",
    titel: "Das Fahrrad",
    rechtsgebiet: "Zivilrecht – BGB AT",
    sachverhalt:
      "A bietet B per WhatsApp sein gebrauchtes Fahrrad für 300 € an. B antwortet: „Abgemacht, ich hole es morgen.“ Am nächsten Tag will A das Rad nicht mehr hergeben, weil C ihm 400 € geboten hat.",
    fallfrage: "Kann B von A die Übereignung und Übergabe des Fahrrads verlangen?",
    loesungsskizze: `Anspruch B gegen A aus § 433 I 1 BGB.
1. Wirksamer Kaufvertrag: zwei übereinstimmende Willenserklärungen (Angebot, Annahme).
 a) Angebot des A: WhatsApp-Nachricht; Rechtsbindungswille (+), essentialia negotii (Kaufsache, Preis, Parteien) bestimmt. Zugang unter Abwesenden § 130 I 1 BGB (+).
 b) Annahme des B: „Abgemacht“ = vorbehaltlose Zustimmung; Zugang (+).
2. Keine rechtshindernden Einwendungen (Formfreiheit; kein Widerruf, § 130 I 2 BGB greift nicht, da Widerruf nicht vor/gleichzeitig zugegangen).
3. Späteres besseres Angebot des C unbeachtlich (pacta sunt servanda).
Ergebnis: Anspruch (+).
Typische Fehler: Urteilsstil, Prüfung ohne Anspruchsgrundlage, fehlende Definition der Willenserklärung, § 145 BGB/Bindung übersehen.`,
  },
  {
    id: "stgb-diebstahl-handy",
    titel: "Das Handy in der Mensa",
    rechtsgebiet: "Strafrecht – BT",
    sachverhalt:
      "T sieht in der Mensa ein unbeaufsichtigtes Smartphone auf dem Nachbartisch liegen. Die Eigentümerin O ist kurz zur Essensausgabe gegangen. T steckt das Handy ein, um es zu behalten, und verlässt die Mensa.",
    fallfrage: "Strafbarkeit des T nach § 242 I StGB?",
    loesungsskizze: `§ 242 I StGB
I. Tatbestand
1. Objektiv: fremde bewegliche Sache (+). Wegnahme = Bruch fremden und Begründung neuen, nicht notwendig tätereigenen Gewahrsams.
 - Gewahrsam O: tatsächliche Sachherrschaft getragen von Herrschaftswillen nach Verkehrsauffassung; kurzzeitige Abwesenheit, räumliche Nähe → gelockerter Gewahrsam (+).
 - Bruch: ohne Willen der O (+). Neuer Gewahrsam: Einstecken (Gewahrsamsenklave) (+).
2. Subjektiv: Vorsatz (+); Zueignungsabsicht: Aneignungsabsicht (dolus directus 1. Grades) + Enteignungsvorsatz (dauerhaft) (+); Rechtswidrigkeit der erstrebten Zueignung und Vorsatz diesbzgl. (+).
II. Rechtswidrigkeit, III. Schuld (+).
Ergebnis: Strafbar gem. § 242 I StGB. (§ 246 subsidiär.)
Typische Fehler: Fundsache/§ 246 vorschnell, Gewahrsamslockerung nicht erörtert, Gewahrsamsenklave nicht erwähnt.`,
  },
  {
    id: "oer-versammlung",
    titel: "Die spontane Demo",
    rechtsgebiet: "Öffentliches Recht – Grundrechte",
    sachverhalt:
      "Studierende versammeln sich spontan vor dem Rathaus, um gegen eine kurzfristig beschlossene Gebührenerhöhung zu protestieren. Eine Anmeldung erfolgte nicht. Die Polizei löst die friedliche Versammlung allein wegen der fehlenden Anmeldung auf.",
    fallfrage: "Ist die Versammlungsfreiheit (Art. 8 I GG) der Studierenden verletzt?",
    loesungsskizze: `Art. 8 I GG
1. Schutzbereich: Versammlung = Zusammenkunft mehrerer Personen zur gemeinsamen, auf öffentliche Meinungsbildung gerichteten Erörterung/Kundgebung; friedlich, ohne Waffen (+). Persönlich: Deutsche (+).
2. Eingriff: Auflösung = klassischer Eingriff (+).
3. Rechtfertigung: Art. 8 II GG Gesetzesvorbehalt für Versammlungen unter freiem Himmel; VersG/Landesversammlungsgesetz – Auflösung bei fehlender Anmeldung.
 - Verfassungskonforme Auslegung: Spontanversammlungen von Anmeldepflicht befreit (BVerfGE 69, 315 – Brokdorf); bloßes Fehlen der Anmeldung rechtfertigt Auflösung nicht.
 - Verhältnismäßigkeit (-).
Ergebnis: Verletzung (+).
Typische Fehler: Brokdorf/Spontanversammlung übersehen, Verhältnismäßigkeit nur behauptet, Schutzbereich ohne Definition.`,
  },
  {
    id: "bgb-minderjaehriger-handy",
    titel: "Der Taschengeld-Kauf",
    rechtsgebiet: "Zivilrecht – BGB AT",
    sachverhalt:
      "Der 16-jährige M kauft ohne Wissen seiner Eltern im Elektronikmarkt des V ein Smartphone für 600 € und bezahlt es mit Geld, das er über ein Jahr aus seinem Taschengeld angespart hat. Als die Eltern davon erfahren, sind sie empört und verlangen von V die Rückzahlung des Kaufpreises.",
    fallfrage: "Ist zwischen M und V ein wirksamer Kaufvertrag zustande gekommen?",
    loesungsskizze: `Wirksamer Kaufvertrag § 433 BGB?
1. Einigung: Angebot/Annahme (+).
2. Wirksamkeit: M beschränkt geschäftsfähig, §§ 2, 106 BGB.
 a) Lediglich rechtlich vorteilhaft, § 107 BGB (-): Kaufpreispflicht.
 b) Einwilligung der Eltern ausdrücklich (-).
 c) § 110 BGB „Taschengeldparagraph“: Leistung mit Mitteln, die zu diesem Zweck oder zur freien Verfügung überlassen wurden; Vertrag erst mit vollständiger Bewirkung wirksam. Taschengeld = zur freien Verfügung; auch angespartes Taschengeld grds. erfasst. Aber: Auslegung des Überlassungszwecks – bei ungewöhnlich hohen Anschaffungen fraglich, ob die Eltern dies gedeckt hätten (vertretbar beide Ergebnisse, Argumentation entscheidend).
 d) Genehmigung § 108 I BGB: Eltern verweigern → endgültig unwirksam, sofern nicht § 110.
Ergebnis: je nach Argumentation zu § 110 BGB vertretbar.
Typische Fehler: § 110 als Einwilligungsfall nicht verstanden, § 107 übersprungen, Abstraktionsprinzip (Übereignung des Geldes) vermischt.`,
  },
  {
    id: "bgb-deliktsrecht-fussball",
    titel: "Der Fußball und die Scheibe",
    rechtsgebiet: "Zivilrecht – Deliktsrecht",
    sachverhalt:
      "Der 25-jährige S kickt auf einer Wiese direkt neben dem Wohnhaus der E einen Fußball mit voller Wucht in Richtung eines improvisierten Tores. Er verfehlt das Tor deutlich, der Ball zertrümmert die Fensterscheibe der E. Die Reparatur kostet 450 €.",
    fallfrage: "Hat E gegen S einen Anspruch auf Zahlung von 450 € aus § 823 I BGB?",
    loesungsskizze: `§ 823 I BGB
1. Rechtsgutsverletzung: Eigentum der E (Substanzverletzung Scheibe) (+).
2. Handlung: Schuss = menschliches, willensgesteuertes Verhalten (+).
3. Haftungsbegründende Kausalität: Äquivalenz (conditio sine qua non) + Adäquanz (+); ggf. Schutzzweck.
4. Rechtswidrigkeit: indiziert durch Rechtsgutsverletzung (Lehre vom Erfolgsunrecht) (+).
5. Verschulden: § 276 II BGB Fahrlässigkeit = Außerachtlassen der im Verkehr erforderlichen Sorgfalt; scharfer Schuss nahe Wohnhaus vorhersehbar und vermeidbar (+). Deliktsfähigkeit § 828 (+).
6. Schaden: § 249 II 1 BGB Geldbetrag statt Herstellung (450 €); haftungsausfüllende Kausalität (+).
Ergebnis: Anspruch (+).
Typische Fehler: Prüfungsreihenfolge, Fahrlässigkeit nur behauptet, § 249 II nicht genannt.`,
  },
  {
    id: "stgb-koerperverletzung-notwehr",
    titel: "Die Ohrfeige im Club",
    rechtsgebiet: "Strafrecht – AT",
    sachverhalt:
      "Im Club wird A von dem deutlich kräftigeren B ohne Grund am Kragen gepackt und gegen die Wand gedrückt. B holt erkennbar zum Faustschlag aus. A stößt B mit beiden Händen kräftig weg, B stürzt und erleidet eine Platzwunde am Hinterkopf.",
    fallfrage: "Hat sich A nach § 223 I StGB strafbar gemacht?",
    loesungsskizze: `§ 223 I StGB
I. Tatbestand: körperliche Misshandlung (üble, unangemessene Behandlung, die Wohlbefinden/körperliche Unversehrtheit nicht nur unerheblich beeinträchtigt) (+); Gesundheitsschädigung (Hervorrufen/Steigern eines pathologischen Zustands) Platzwunde (+). Kausalität, objektive Zurechnung (+). Vorsatz: dolus eventualis bzgl. Sturz/Verletzung (+).
II. Rechtswidrigkeit: Notwehr § 32 StGB
 1. Notwehrlage: gegenwärtiger rechtswidriger Angriff auf Körper/Freiheit des A (+).
 2. Notwehrhandlung: erforderlich = geeignet + relativ mildestes Mittel; Wegstoßen gegen kräftigeren Angreifer (+); Gebotenheit: keine Einschränkungen (keine Provokation, kein krasses Missverhältnis) (+).
 3. Verteidigungswille (+).
Ergebnis: gerechtfertigt, nicht strafbar.
Typische Fehler: Notwehr im Tatbestand, Erforderlichkeit mit Verhältnismäßigkeit verwechselt, Vorsatz bzgl. Verletzung übersehen.`,
  },
  {
    id: "oer-verwaltungsakt-gaststaette",
    titel: "Die Sperrstunde",
    rechtsgebiet: "Öffentliches Recht – Verwaltungsrecht AT",
    sachverhalt:
      "Die zuständige Behörde ordnet gegenüber Wirt W per Bescheid an, dass seine Gaststätte wegen wiederholter Lärmbeschwerden ab sofort um 23 Uhr schließen muss. W möchte wissen, wie er sich wehren kann und ob er überhaupt durch einen Verwaltungsakt betroffen ist.",
    fallfrage: "Handelt es sich bei der Anordnung um einen Verwaltungsakt im Sinne von § 35 S. 1 VwVfG?",
    loesungsskizze: `§ 35 S. 1 VwVfG – Merkmale:
1. Hoheitliche Maßnahme: einseitig, öffentlich-rechtlich (Gaststätten-/Immissionsschutzrecht) (+).
2. Behörde i.S.d. § 1 IV VwVfG (+).
3. Auf dem Gebiet des öffentlichen Rechts (+).
4. Regelung: auf Setzung einer Rechtsfolge gerichtet (Gebot zur Schließung um 23 Uhr) (+).
5. Einzelfall: konkret-individuell (W, seine Gaststätte) (+).
6. Außenwirkung: Rechtsfolge gegenüber W als außerhalb der Verwaltung stehendem Bürger (+).
Ergebnis: VA (+) → Rechtsschutz: Widerspruch/Anfechtungsklage (§ 42 I Alt. 1 VwGO), ggf. Eilrechtsschutz § 80 V VwGO.
Typische Fehler: Merkmale nur aufgezählt ohne Definition, Regelung vs. bloßer Hinweis nicht abgegrenzt, Allgemeinverfügung (§ 35 S. 2) unnötig breit.`,
  },
];

export function findeFall(id: string) {
  return FAELLE.find((f) => f.id === id);
}

export type Schwierigkeit = "anfaenger" | "fortgeschritten" | "examen";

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

export type FallMeta = {
  konzepte: string[];
  schwierigkeit: Schwierigkeit;
  /** Wer die Skizze juristisch geprüft hat. Pflicht vor dem Launch (Person mit 1. Staatsexamen). */
  geprueftVon: string | null;
};

/** Konzept-Zuordnung für das Lernermodell und die Fallauswahl. */
export const FALL_META: Record<string, FallMeta> = {
  "bgb-kaufvertrag-fahrrad": { konzepte: ["willenserklaerung", "rechtsbindungswille", "angebot_annahme", "gutachtenstil"], schwierigkeit: "anfaenger", geprueftVon: null },
  "stgb-diebstahl-handy": { konzepte: ["fremdheit", "wegnahme", "gewahrsam", "zueignungsabsicht"], schwierigkeit: "anfaenger", geprueftVon: null },
  "oer-versammlung": { konzepte: ["versammlung_schutzbereich", "grundrechtseingriff", "verhaeltnismaessigkeit"], schwierigkeit: "fortgeschritten", geprueftVon: null },
  "bgb-minderjaehriger-handy": { konzepte: ["beschraenkte_geschaeftsfaehigkeit", "taschengeldparagraph", "angebot_annahme"], schwierigkeit: "fortgeschritten", geprueftVon: null },
  "bgb-deliktsrecht-fussball": { konzepte: ["rechtsgutsverletzung", "haftungsbegruendende_kausalitaet", "fahrlaessigkeit"], schwierigkeit: "anfaenger", geprueftVon: null },
  "stgb-koerperverletzung-notwehr": { konzepte: ["koerperliche_misshandlung", "notwehr"], schwierigkeit: "fortgeschritten", geprueftVon: null },
  "oer-verwaltungsakt-gaststaette": { konzepte: ["verwaltungsakt"], schwierigkeit: "anfaenger", geprueftVon: null },
};

export const fallMeta = (id: string): FallMeta => FALL_META[id] ?? { konzepte: [], schwierigkeit: "fortgeschritten", geprueftVon: null };
