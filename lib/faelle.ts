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
];

export function findeFall(id: string) {
  return FAELLE.find((f) => f.id === id);
}
