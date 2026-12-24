import type { FallEintrag } from "../faelle";

export const STRAF: FallEintrag[] = [
  {
    id: "stgb-diebstahl-handy",
    titel: "Das Handy in der Mensa",
    rechtsgebiet: "Strafrecht – Eigentumsdelikte",
    schwierigkeit: "anfaenger",
    konzepte: ["fremdheit", "wegnahme", "gewahrsam", "zueignungsabsicht"],
    sachverhalt:
      "T sieht in der Mensa ein unbeaufsichtigtes Smartphone auf dem Nachbartisch liegen. Die Eigentümerin O ist kurz zur Essensausgabe gegangen.\nT steckt das Handy ein, um es zu behalten, und verlässt die Mensa.",
    fallfrage: "Strafbarkeit des T nach § 242 I StGB?",
    loesungsskizze: `§ 242 I StGB
I. Tatbestand
1. Objektiv
 a) Fremde bewegliche Sache: Das Handy gehört O (+), knapp.
 b) Wegnahme = Bruch fremden und Begründung neuen, nicht notwendig tätereigenen Gewahrsams.
 aa) Fremder Gewahrsam: tatsächliche Sachherrschaft, getragen von einem Herrschaftswillen, nach der Verkehrsauffassung. O ist nur kurz und in der Nähe; sie weiß, wo das Handy liegt, und kann jederzeit zurückkehren. Gelockerter Gewahrsam der O (+), das Handy ist weder verloren noch vergessen.
 bb) Bruch: Aufhebung gegen oder ohne den Willen der O (+).
 cc) Neuer Gewahrsam: Einstecken in die eigene Kleidung (Gewahrsamsenklave), die Wegnahme ist schon in der Mensa vollendet (+).
2. Subjektiv
 a) Vorsatz bezüglich aller objektiven Merkmale (+).
 b) Zueignungsabsicht: Absicht zumindest vorübergehender Aneignung und Vorsatz dauernder Enteignung; T will das Handy behalten (+).
 c) Rechtswidrigkeit der erstrebten Zueignung und Vorsatz diesbezüglich (+), kein Anspruch auf das Handy.
II. Rechtswidrigkeit und III. Schuld (+).
Die Unterschlagung nach § 246 I StGB tritt als subsidiär zurück.
Schwerpunkt: Gewahrsam trotz kurzer Abwesenheit, Vollendung der Wegnahme.
Ergebnis: strafbar nach § 242 I StGB.
Typische Fehler: Handy als Fundsache behandelt und vorschnell § 246 StGB geprüft, Gewahrsamslockerung nicht erörtert, Gewahrsamsenklave nicht erwähnt, Aneignung und Enteignung nicht getrennt.`,
  },
  {
    id: "stgb-koerperverletzung-notwehr",
    titel: "Gerangel im Club",
    rechtsgebiet: "Strafrecht – Allgemeiner Teil",
    schwierigkeit: "fortgeschritten",
    konzepte: ["koerperliche_misshandlung", "notwehr"],
    sachverhalt:
      "Im Club wird A von dem deutlich kräftigeren B ohne Grund am Kragen gepackt und gegen die Wand gedrückt. B holt erkennbar zum Faustschlag aus.\nA stößt B mit beiden Händen kräftig weg, B stürzt und erleidet eine Platzwunde am Hinterkopf.",
    fallfrage: "Hat sich A nach § 223 I StGB strafbar gemacht?",
    loesungsskizze: `§ 223 I StGB
I. Tatbestand
1. Körperliche Misshandlung = üble, unangemessene Behandlung, die das körperliche Wohlbefinden oder die körperliche Unversehrtheit nicht nur unerheblich beeinträchtigt: Stoß und Sturz (+). Gesundheitsschädigung = Hervorrufen oder Steigern eines krankhaften Zustands: Platzwunde (+).
2. Kausalität und objektive Zurechnung (+).
3. Vorsatz: A stößt kräftig und nimmt Sturz und Verletzung zumindest in Kauf (dolus eventualis) (+).
II. Rechtswidrigkeit: Notwehr, § 32 StGB
1. Notwehrlage: gegenwärtiger rechtswidriger Angriff auf Körper und Freiheit des A. B hält A fest und holt aus, der Angriff läuft bereits (+).
2. Notwehrhandlung gegen den Angreifer
 a) Erforderlich = geeignet und das mildeste unter den gleich wirksamen Mitteln. Gegen den kräftigeren B steht kein milderes, ebenso sicheres Mittel bereit; bloßes Zureden wäre unsicher (+). Keine Abwägung der Rechtsgüter.
 b) Geboten: keine Einschränkung, insbesondere keine Provokation durch A, kein krasses Missverhältnis (+).
3. Verteidigungswille (+).
Schwerpunkt: Erforderlichkeit.
Ergebnis: gerechtfertigt, A ist nicht strafbar.
Typische Fehler: Notwehr schon im Tatbestand geprüft, Erforderlichkeit mit Verhältnismäßigkeit verwechselt, Vorsatz bezüglich der Verletzung übersehen, Verteidigungswille vergessen.`,
  },
  {
    id: "stgb-ruecktritt-messer",
    titel: "Der zweite Stich",
    rechtsgebiet: "Strafrecht – Allgemeiner Teil",
    schwierigkeit: "fortgeschritten",
    konzepte: ["versuch", "ruecktritt_versuch", "koerperliche_misshandlung"],
    sachverhalt:
      "T will O nach einem heftigen Streit töten und sticht ihm mit einem Küchenmesser in die Schulter. Er erkennt, dass die Wunde nicht lebensgefährlich ist und dass er ohne Weiteres noch einmal zustechen könnte.\nAls O ihn anfleht aufzuhören, bekommt T Mitleid, wirft das Messer weg und geht. Die Wunde wird genäht und verheilt.",
    fallfrage: "Hat sich T strafbar gemacht? Mordmerkmale sind nicht zu prüfen.",
    loesungsskizze: `A. §§ 212 I, 22, 23 I StGB (versuchter Totschlag)
Vorprüfung: O lebt, keine Vollendung (+). Versuch strafbar: Totschlag ist Verbrechen, §§ 23 I, 12 I StGB (+).
I. Tatentschluss: T will O töten, Absicht (+).
II. Unmittelbares Ansetzen, § 22 StGB: Mit dem Stich hat T die Ausführungshandlung schon vorgenommen (+).
III. Rechtswidrigkeit und Schuld (+).
IV. Rücktritt, § 24 I 1 Alt. 1 StGB (persönlicher Strafaufhebungsgrund)
1. Kein fehlgeschlagener Versuch. Fehlgeschlagen ist er, wenn der Täter glaubt, den Erfolg mit den vorhandenen Mitteln nicht mehr ohne zeitliche Zäsur herbeiführen zu können.
 Einzelaktstheorie: Der erste Stich ist für sich gescheitert, Rücktritt ausgeschlossen. Gesamtbetrachtungslehre (h.M.): Maßgeblich ist der Rücktrittshorizont nach der letzten Ausführungshandlung; T konnte sofort weiter zustechen, also nicht fehlgeschlagen. Für die h.M. sprechen der Opferschutz und der einheitliche Lebensvorgang.
2. Unbeendeter Versuch: T weiß, dass die Wunde nicht tödlich ist, er hat aus seiner Sicht noch nicht alles Nötige getan. Aufgeben genügt.
3. Aufgabe der weiteren Tat (+).
4. Freiwillig = aus autonomen Motiven; Mitleid, kein äußerer Zwang (+).
Ergebnis A: Wegen versuchten Totschlags nicht strafbar.
B. §§ 223 I, 224 I StGB (vollendete gefährliche Körperverletzung)
1. Körperliche Misshandlung und Gesundheitsschädigung: Stichwunde (+).
2. § 224 I Nr. 2 Alt. 2 StGB: Küchenmesser als gefährliches Werkzeug, nach Beschaffenheit und konkreter Verwendung geeignet, erhebliche Verletzungen zu verursachen (+).
3. § 224 I Nr. 5 StGB: das Leben gefährdende Behandlung; nach h.M. genügt die abstrakte Eignung. Stich in den Schulterbereich, gut vertretbar (+).
4. Vorsatz: Der Tötungsvorsatz schließt den Körperverletzungsvorsatz ein (+).
5. Rechtswidrigkeit, Schuld (+). Der Rücktritt vom Totschlagsversuch lässt die bereits vollendete Körperverletzung unberührt.
Ergebnis B: (+).
Schwerpunkt: Fehlschlag, unbeendeter Versuch, Freiwilligkeit.
Ergebnis: T ist strafbar nach §§ 223 I, 224 I Nr. 2 Alt. 2, Nr. 5 StGB.
Typische Fehler: Rücktritt vor der Schuld geprüft, fehlgeschlagener Versuch übersprungen, beendeten und unbeendeten Versuch verwechselt, vollendete Körperverletzung vergessen.`,
  },
  {
    id: "stgb-mittaeter-lagerraum",
    titel: "Schmiere stehen",
    rechtsgebiet: "Strafrecht – Allgemeiner Teil",
    schwierigkeit: "fortgeschritten",
    konzepte: ["mittaeterschaft", "wegnahme", "zueignungsabsicht"],
    sachverhalt:
      "A und B wollen nachts aus dem Lagerraum eines Elektronikmarkts Fernseher stehlen. A entwickelt den Plan und besorgt den Transporter.\nIn der Tatnacht bricht B allein das Tor auf und trägt vier Fernseher hinaus. A wartet im Wagen an der Straßenecke und hält mit B Telefonkontakt, um ihn notfalls vor Wachleuten zu warnen.\nAnschließend fährt er die Beute weg. Wie abgesprochen bekommt jeder zwei Geräte.",
    fallfrage: "Hat sich A wegen Diebstahls strafbar gemacht?",
    loesungsskizze: `Vorweg: B als Tatnächster hat §§ 242 I, 243 I 2 Nr. 1 StGB verwirklicht (kurz feststellen).
Strafbarkeit des A nach §§ 242 I, 243 I 2 Nr. 1, 25 II StGB
I. Objektiver Tatbestand
1. Fremde bewegliche Sachen: Fernseher (+).
2. Wegnahme: A selbst hat nichts weggenommen. Zurechnung der Handlungen des B nach § 25 II StGB:
 a) Gemeinsamer Tatplan (+).
 b) Gemeinschaftliche Ausführung, Abgrenzung zur Beihilfe (§ 27 StGB):
 Rechtsprechung: wertende Gesamtbetrachtung nach Interesse am Erfolg, Umfang der Beteiligung, Tatherrschaft oder Wille dazu. A erhält die halbe Beute, plant, sichert ab, fährt: Täter.
 Tatherrschaftslehre: funktionale Tatherrschaft, also ein Beitrag, mit dem die Tat steht und fällt. A leistet Planung, Absicherung und Abtransport; das gleicht aus, dass er nicht selbst im Lager ist: Täter. Selbst wer einen Beitrag im Ausführungsstadium verlangt, findet ihn im Telefonkontakt während der Tat.
 Alle Ansichten kommen zum gleichen Ergebnis, der Streit ist nicht zu entscheiden.
II. Subjektiver Tatbestand
1. Vorsatz bezüglich Wegnahme und gemeinsamer Begehung (+).
2. Zueignungsabsicht muss A in eigener Person haben, sie wird nicht zugerechnet: Zwei Geräte will er selbst behalten, die anderen B verschaffen (+).
III. Rechtswidrigkeit, Schuld (+).
IV. Besonders schwerer Fall, § 243 I 2 Nr. 1 StGB: Einbrechen in einen Geschäftsraum. Tatbezogenes Regelbeispiel, vom Plan und Vorsatz des A umfasst (+).
Schwerpunkt: Abgrenzung von Mittäterschaft und Beihilfe.
Ergebnis: A ist strafbar nach §§ 242 I, 243 I 2 Nr. 1, 25 II StGB.
Typische Fehler: Zueignungsabsicht über § 25 II StGB zugerechnet, Meinungsstreit trotz gleicher Ergebnisse entschieden, § 243 StGB als Tatbestand statt als Strafzumessungsregel geprüft, Tatnächsten nicht zuerst betrachtet.`,
  },
  {
    id: "stgb-unterlassen-bergfuehrer",
    titel: "In der Gletscherspalte",
    rechtsgebiet: "Strafrecht – Allgemeiner Teil",
    schwierigkeit: "fortgeschritten",
    konzepte: ["unterlassungsdelikt", "garantenstellung"],
    sachverhalt:
      "Bergführer F führt K gegen Bezahlung über einen Gletscher. K rutscht in eine Spalte, bricht sich das Bein und ruft um Hilfe.\nF hat Seil und Funkgerät dabei, geht aber weiter, weil er die letzte Seilbahn erreichen will. Ihm ist klar, dass K in der Nacht erfrieren kann, und er findet sich damit ab.\nEine Stunde später hört Wanderer W die Rufe. Er hat ein Handy mit Empfang, ruft aber niemanden an, weil er keinen Ärger haben will.\nK stirbt in der Nacht an Unterkühlung. Hätte F sofort Hilfe geholt, wäre K mit an Sicherheit grenzender Wahrscheinlichkeit gerettet worden.",
    fallfrage: "Wie haben sich F und W strafbar gemacht? Mordmerkmale und § 221 StGB sind nicht zu prüfen.",
    loesungsskizze: `A. Strafbarkeit des F nach §§ 212 I, 13 I StGB (Totschlag durch Unterlassen)
I. Tatbestand
1. Erfolg: K ist tot (+).
2. Unterlassen: Der Schwerpunkt der Vorwerfbarkeit liegt darin, dass F nicht hilft. Gebotene Handlung: Bergung mit Seil oder Notruf per Funk; F war dazu fähig (+).
3. Hypothetische Kausalität: Könnte die gebotene Handlung nicht hinzugedacht werden, ohne dass der Erfolg mit an Sicherheit grenzender Wahrscheinlichkeit entfiele? Laut Sachverhalt (+).
4. Garantenstellung, § 13 I StGB: Beschützergarant durch tatsächliche Übernahme der Führung; K hat sich im Vertrauen darauf auf den Gletscher begeben (+).
5. Entsprechungsklausel: bei reinen Erfolgsdelikten unproblematisch (+). Objektive Zurechnung (+).
6. Vorsatz: F kennt Lage, Handlungsmöglichkeit und die Umstände seiner Garantenstellung und findet sich mit dem Tod ab, dolus eventualis (+).
II. Rechtswidrigkeit (+).
III. Schuld: Normgemäßes Verhalten war zumutbar; die verpasste Seilbahn wiegt gegen ein Leben nichts (+).
Ergebnis F: §§ 212 I, 13 I StGB (+). § 323c I StGB tritt zurück.
B. Strafbarkeit des W
1. §§ 212 I, 13 I StGB (-): W hat keine Garantenstellung. Die allgemeine Pflicht, in Notlagen zu helfen, genügt nicht.
2. § 323c I StGB: Unglücksfall = plötzliches Ereignis, das erhebliche Gefahr für Personen oder Sachen bringt (+). Hilfe erforderlich und möglich, Notruf genügt (+). Zumutbar: ohne eigene Gefahr, der Wunsch nach Ruhe zählt nicht (+). Vorsatz, Rechtswidrigkeit, Schuld (+).
Ergebnis W: § 323c I StGB (+).
Schwerpunkt: Garantenstellung und hypothetische Kausalität.
Ergebnis: F ist strafbar nach §§ 212 I, 13 I StGB, W nach § 323c I StGB.
Typische Fehler: Hilfspflicht aus § 323c StGB als Garantenstellung behandelt, Garantenstellung behauptet statt hergeleitet, hypothetische Kausalität mit der normalen Kausalitätsformel geprüft, F und W gemeinsam geprüft.`,
  },
  {
    id: "stgb-anstiftung-verwechslung",
    titel: "Der falsche Mann im Park",
    rechtsgebiet: "Strafrecht – Allgemeiner Teil",
    schwierigkeit: "examen",
    konzepte: ["koerperliche_misshandlung", "identitaetsirrtum", "anstiftung"],
    sachverhalt:
      "X will sich an O rächen. Sie zeigt T ein Foto von O, beschreibt ihm dessen täglichen Heimweg durch den Park und verspricht 500 €, wenn T den O dort mit den Fäusten verprügelt.\nT wartet in der Dämmerung am Weg. Zufällig kommt D vorbei, der O ähnlich sieht.\nT hält D für O und schlägt ihm zweimal ins Gesicht. D erleidet einen Nasenbeinbruch.",
    fallfrage: "Haben sich T und X wegen Körperverletzung strafbar gemacht? § 224 StGB ist nicht zu prüfen.",
    loesungsskizze: `A. Strafbarkeit des T nach § 223 I StGB (Haupttäter zuerst)
1. Körperliche Misshandlung und Gesundheitsschädigung des D: Schläge, Nasenbeinbruch (+).
2. Vorsatz: T wollte O treffen, traf D. Error in persona: Sein Vorsatz hatte sich auf den Menschen vor ihm konkretisiert, und genau diesen hat er getroffen. Über die Identität irrte er nur im Motiv; bei gleichwertigen Tatobjekten (Mensch und Mensch) unbeachtlich, § 16 I 1 StGB greift nicht (+). Keine aberratio ictus, denn der Schlag ging nicht fehl.
3. Rechtswidrigkeit, Schuld (+). Strafantrag, § 230 I StGB.
Ergebnis T: (+).
B. Strafbarkeit der X nach §§ 223 I, 26 StGB
I. Objektiv
1. Vorsätzliche rechtswidrige Haupttat des T (+).
2. Bestimmen = Hervorrufen des Tatentschlusses: Foto, Wegbeschreibung und 500 € (+).
II. Subjektiv: doppelter Anstiftervorsatz (Haupttat und Bestimmen)
Problem: Wie wirkt die Verwechslung des Haupttäters auf X?
1. Rechtsprechung und Teile der Literatur: Auch für X grundsätzlich unbeachtlich, solange die Verwechslung im Rahmen des nach der Lebenserfahrung Vorhersehbaren bleibt. Dämmerung, Ähnlichkeit und gleicher Weg sprechen dafür: Vorsatz (+).
2. Gegenansicht: Für X sei die Tat fehlgegangen wie bei der aberratio ictus. Es bliebe nur versuchte Anstiftung; § 30 I StGB erfasst aber nur Verbrechen, § 223 StGB ist Vergehen (§ 12 II StGB). X wäre insoweit straflos, es bliebe § 229 StGB.
3. Entscheidung nötig, die Ergebnisse unterscheiden sich. Für 1.: X überlässt T die Auswahl des Opfers vor Ort und trägt damit das Risiko einer Verwechslung; das angegriffene Rechtsgut ist dasselbe. Für 2.: X hatte allein O im Sinn, sonst müsste ihr auch jede weitere Verwechslung zugerechnet werden. Beides vertretbar.
III. Rechtswidrigkeit, Schuld (+).
Schwerpunkt: Wirkung des error in persona auf die Anstifterin.
Ergebnis: T nach § 223 I StGB; X nach §§ 223 I, 26 StGB (a.A. vertretbar).
Typische Fehler: error in persona und aberratio ictus verwechselt, Anstifterin vor dem Haupttäter geprüft, § 30 I StGB auf ein Vergehen angewendet, Streit ohne Bezug zum Sachverhalt dargestellt.`,
  },
  {
    id: "stgb-irrtum-pfefferspray",
    titel: "Der vermeintliche Überfall",
    rechtsgebiet: "Strafrecht – Allgemeiner Teil",
    schwierigkeit: "examen",
    konzepte: ["koerperliche_misshandlung", "notwehr", "erlaubnistatbestandsirrtum", "fahrlaessigkeitsdelikt"],
    sachverhalt:
      "A geht nachts allein nach Hause. Hinter ihr nähern sich schnelle Schritte. Als sie sich umdreht, greift ein Mann gerade in seine Jacke. A glaubt, er wolle ein Messer ziehen und sie überfallen, und sprüht ihm Pfefferspray ins Gesicht.\nTatsächlich wollte O ihr das Portemonnaie zurückgeben, das sie kurz zuvor verloren hatte. Er hatte ihr mehrmals laut „Sie haben etwas verloren!“ nachgerufen. Das hätte A hören können, wenn sie genauer hingehört hätte.\nO hat mehrere Stunden lang starke Augenschmerzen und stellt Strafantrag.",
    fallfrage: "Hat sich A wegen Körperverletzung strafbar gemacht? § 224 StGB ist nicht zu prüfen.",
    loesungsskizze: `A. § 223 I StGB
I. Tatbestand: körperliche Misshandlung und Gesundheitsschädigung durch das Spray (+), Vorsatz (+).
II. Rechtswidrigkeit: Notwehr, § 32 StGB? O greift nicht an, objektiv keine Notwehrlage (-). Die Tat ist rechtswidrig.
III. Erlaubnistatbestandsirrtum (Standort je nach Ansicht, üblich vor oder in der Schuld)
1. Liegt er vor? A stellt sich einen Sachverhalt vor, der sie rechtfertigen würde, wenn er vorläge. Hypothetische Notwehr vollständig prüfen:
 a) Vorgestellter gegenwärtiger rechtswidriger Angriff: Überfall mit Messer steht unmittelbar bevor (+).
 b) Erforderlich: Pfefferspray geeignet und gegenüber einem Messerangriff ein mildes Mittel (+). Geboten (+).
 c) Verteidigungswille (+).
2. Rechtsfolge, umstritten:
 a) Strenge Schuldtheorie: jeder Irrtum über die Rechtswidrigkeit ist Verbotsirrtum, § 17 StGB. Hier vermeidbar, A wäre aus Vorsatzdelikt strafbar.
 b) Lehre von den negativen Tatbestandsmerkmalen: § 16 I 1 StGB direkt, kein Vorsatz.
 c) Eingeschränkte Schuldtheorie: § 16 I 1 StGB analog, das Vorsatzunrecht entfällt.
 d) Rechtsfolgenverweisende eingeschränkte Schuldtheorie: Vorsatz bleibt, die Vorsatzschuld entfällt, Rechtsfolge wie § 16 I 1 StGB.
3. Entscheidung nur gegen a) nötig, b) bis d) führen zum gleichen Ergebnis. Gegen a): A will sich rechtstreu verhalten und irrt über Tatsachen, nicht über Recht und Unrecht; das entspricht dem Tatumstandsirrtum.
Ergebnis A: § 223 I StGB (-).
B. § 229 StGB (§ 16 I 2 StGB)
1. Erfolg und Kausalität (+).
2. Objektive Sorgfaltspflichtverletzung und Vorhersehbarkeit: O hat mehrmals laut gerufen, bei sorgfältigem Hinhören wäre der Irrtum vermeidbar gewesen (+). Zurechnung (+).
3. Rechtswidrigkeit (+), Schuld mit subjektiver Sorgfaltspflichtverletzung (+). Strafantrag, § 230 I StGB (+).
Ergebnis B: (+).
Schwerpunkt: hypothetische Notwehrprüfung und Rechtsfolge des Irrtums.
Ergebnis: A ist nur nach § 229 StGB strafbar.
Typische Fehler: Notwehr wegen der Vorstellung der A bejaht, hypothetische Rechtfertigung nicht vollständig geprüft, mit dem Erlaubnisirrtum (§ 17 StGB) verwechselt, § 229 StGB vergessen.`,
  },
  {
    id: "stgb-fahrlaessigkeit-radfahrerin",
    titel: "Zu dicht überholt",
    rechtsgebiet: "Strafrecht – Allgemeiner Teil",
    schwierigkeit: "examen",
    konzepte: ["fahrlaessigkeitsdelikt", "objektive_zurechnung"],
    sachverhalt:
      "Lkw-Fahrer L überholt innerorts die Radfahrerin O. Er hält nur 75 cm Abstand, vorgeschrieben sind 1,50 m.\nO ist stark betrunken. Sie erschrickt, reißt den Lenker herum und gerät mit den Beinen unter ein Hinterrad. Beide Beine sind gebrochen.\nEin Gutachten ergibt: Wegen ihrer Trunkenheit hätte O möglicherweise genauso reagiert, wenn L den vorgeschriebenen Abstand eingehalten hätte.",
    fallfrage: "Hat sich L nach § 229 StGB strafbar gemacht?",
    loesungsskizze: `§ 229 StGB
I. Tatbestand
1. Erfolg: Körperverletzung der O, beide Beine gebrochen (+).
2. Handlung und Kausalität: Ohne das Überholen wäre der Unfall in seiner konkreten Gestalt entfallen (+). Dass es bei korrektem Abstand vielleicht auch so gekommen wäre, ist ein hypothetischer Verlauf und ändert an der Kausalität nichts.
3. Objektive Sorgfaltspflichtverletzung: Mindestabstand von 1,50 m innerorts nach § 5 IV 3 StVO unterschritten (+). Objektive Vorhersehbarkeit: Schreckreaktionen von Radfahrenden sind bei dichtem Überholen naheliegend (+).
4. Objektive Zurechnung: Pflichtwidrigkeitszusammenhang. Hat sich gerade die Pflichtverletzung im Erfolg verwirklicht?
 a) Vermeidbarkeitstheorie (Rechtsprechung, h.L.): Zurechnung nur, wenn der Erfolg bei pflichtgemäßem Verhalten mit an Sicherheit grenzender Wahrscheinlichkeit ausgeblieben wäre. Laut Gutachten offen; Zweifel wirken für den Angeklagten, in dubio pro reo: (-).
 b) Risikoerhöhungslehre: Es genügt, dass L das Risiko gegenüber dem erlaubten Maß deutlich erhöht hat. Halber Abstand: (+).
 c) Entscheidung: Gegen b) spricht, dass ein Verletzungsdelikt so zum Gefährdungsdelikt wird und der Zweifelssatz leerläuft. Für b) spricht, dass der Verkehrsschutz sonst gerade gegenüber geschwächten Personen versagt. Mit guter Begründung beides vertretbar, naheliegend a).
Ergebnis nach a): Der Erfolg ist L nicht zuzurechnen.
Schwerpunkt: rechtmäßiges Alternativverhalten.
Ergebnis: nach h.M. nicht strafbar nach § 229 StGB (a.A. vertretbar).
Typische Fehler: Kausalität statt Zurechnung verneint, Mitverschulden der O verrechnet (im Strafrecht gibt es keine Verschuldenskompensation), Zweifelssatz nicht angewendet, Sorgfaltspflichtverletzung ohne Norm behauptet.`,
  },
  {
    id: "stgb-sachbeschaedigung-garagentor",
    titel: "Das bemalte Garagentor",
    rechtsgebiet: "Strafrecht – Eigentumsdelikte",
    schwierigkeit: "anfaenger",
    konzepte: ["fremdheit", "sachbeschaedigung"],
    sachverhalt:
      "T ärgert sich über das kahle weiße Garagentor seiner Nachbarin N. In der Nacht besprüht er es ohne ihr Wissen mit einem großen bunten Schriftzug.\nDas Tor funktioniert weiterhin einwandfrei. Die Farbe lässt sich nur mit einem Spezialreiniger entfernen, bleibende Schäden entstehen dabei nicht. Eine Fachfirma verlangt dafür 350 €.\nT wusste, dass N die Bemalung nicht wollte, hält sie aber für eine Verschönerung. N stellt Strafantrag.",
    fallfrage: "Hat sich T nach § 303 StGB strafbar gemacht?",
    loesungsskizze: `A. § 303 I StGB
1. Fremde Sache: Garagentor der N, auch unbewegliche Sachen sind erfasst (+).
2. Beschädigen = nicht ganz unerhebliche Verletzung der Substanz oder Beeinträchtigung der bestimmungsgemäßen Brauchbarkeit. Die Farbe lässt sich ohne bleibende Schäden entfernen, Substanz (-). Das Tor funktioniert, Brauchbarkeit (-). Eine bloße Veränderung des Aussehens genügt für Absatz 1 nach h.M. nicht; dafür gibt es Absatz 2.
Ergebnis A: (-).
B. § 303 II StGB
I. Objektiver Tatbestand
1. Fremde Sache (+).
2. Veränderung des Erscheinungsbilds: großer bunter Schriftzug auf weißem Tor (+).
3. Nicht nur unerheblich: auffällig und großflächig (+).
4. Nicht nur vorübergehend: Die Farbe verschwindet nicht von selbst und lässt sich nur mit Spezialreiniger und einigem Aufwand beseitigen (+). Abgrenzung: Kreide oder ein leicht ablösbarer Zettel.
5. Unbefugt: ohne Einverständnis der N und ohne sonstige Erlaubnis (+).
II. Subjektiv: Vorsatz bezüglich aller Merkmale. T weiß, dass N das nicht will; dass er es schön findet, ist ein unbeachtliches Motiv (+).
III. Rechtswidrigkeit: Kunstfreiheit gibt kein Recht, fremdes Eigentum zu benutzen (+). Schuld (+).
IV. Strafantrag, § 303c StGB (+).
Schwerpunkt: Beschädigen in Absatz 1 und Dauerhaftigkeit in Absatz 2.
Ergebnis: strafbar nach § 303 II StGB.
Typische Fehler: Absatz 1 und 2 nicht getrennt geprüft, Beschädigen ohne Definition bejaht, das Merkmal „unbefugt“ übergangen, Motiv und Vorsatz vermischt.`,
  },
  {
    id: "stgb-raub-handtasche",
    titel: "Die entrissene Handtasche",
    rechtsgebiet: "Strafrecht – Eigentumsdelikte",
    schwierigkeit: "fortgeschritten",
    konzepte: ["wegnahme", "zueignungsabsicht", "raubgewalt"],
    sachverhalt:
      "T fährt mit dem Fahrrad von hinten auf die Fußgängerin O zu. Ihre Handtasche hängt lose über der Schulter. T reißt sie im Vorbeifahren so schnell an sich, dass O erst reagiert, als er schon mehrere Meter weiter ist. Er will Tasche und Inhalt behalten.\nAbwandlung: O bemerkt T rechtzeitig und hält die Tasche mit beiden Händen fest. T zerrt daran, bis O stürzt und loslassen muss, und fährt mit der Tasche davon.",
    fallfrage: "Wie hat sich T im Ausgangsfall und in der Abwandlung nach den §§ 242, 249 StGB strafbar gemacht?",
    loesungsskizze: `Ausgangsfall
A. § 249 I StGB
1. Wegnahme einer fremden beweglichen Sache (+).
2. Raubmittel: Gewalt gegen eine Person = körperlich wirkender Zwang, der geleisteten oder erwarteten Widerstand überwinden soll. T nutzt Überraschung und Schnelligkeit; O kommt gar nicht dazu, Widerstand zu leisten. List und Tempo prägen die Tat, nicht Kraft gegen die Person (-). Eine Drohung liegt nicht vor.
Ergebnis: (-).
B. § 242 I StGB
1. Fremde bewegliche Sache (+). Wegnahme: Gewahrsam der O an der am Körper getragenen Tasche, Bruch ohne ihren Willen, neuer Gewahrsam des T mit dem Wegfahren (+).
2. Vorsatz und Zueignungsabsicht bezüglich Tasche und Inhalt (+). Rechtswidrigkeit, Schuld (+).
Ergebnis: § 242 I StGB (+).
Abwandlung: § 249 I StGB
1. Gewalt gegen eine Person: O hält fest, leistet also Widerstand. Das Zerren bis zum Sturz wirkt körperlich auf sie ein und überwindet diesen Widerstand (+).
2. Wegnahme: nach dem äußeren Erscheinungsbild nimmt T, O gibt nicht (Rechtsprechung). Auch nach der Literatur, die für §§ 253, 255 StGB eine Vermögensverfügung verlangt, liegt keine Weggabe vor. Wegnahme (+), kein Streitentscheid nötig.
3. Verknüpfung: T setzt die Gewalt ein, um wegnehmen zu können (Finalzusammenhang) (+).
4. Vorsatz, Zueignungsabsicht (+). Rechtswidrigkeit, Schuld (+).
Ergebnis: § 249 I StGB (+); §§ 242 und 240 StGB treten zurück.
Schwerpunkt: Gewaltbegriff und Finalzusammenhang.
Ergebnis: Ausgangsfall § 242 I StGB, Abwandlung § 249 I StGB.
Typische Fehler: Jedes schnelle Entreißen als Gewalt gewertet, Finalzusammenhang nicht geprüft, Abgrenzung zur räuberischen Erpressung übersehen, § 242 StGB im Ausgangsfall vergessen.`,
  },
  {
    id: "stgb-betrug-konzertkarten",
    titel: "Karten, die es nicht gibt",
    rechtsgebiet: "Strafrecht – Vermögensdelikte",
    schwierigkeit: "fortgeschritten",
    konzepte: ["betrug"],
    sachverhalt:
      "T bietet online zwei Karten für ein ausverkauftes Konzert zum Preis von 240 € an. Er besitzt keine Karten und will auch keine besorgen.\nAuf Nachfrage schickt er O ein Foto von Karten, das er im Internet gefunden hat, und verspricht den Versand, sobald das Geld da ist.\nO ist etwas misstrauisch, hält das Angebot am Ende aber für echt genug und überweist. T meldet sich nicht mehr und behält das Geld.",
    fallfrage: "Hat sich T nach § 263 I StGB strafbar gemacht?",
    loesungsskizze: `§ 263 I StGB
I. Objektiver Tatbestand
1. Täuschung über Tatsachen: Tatsachen sind dem Beweis zugängliche Zustände oder Vorgänge der Gegenwart oder Vergangenheit, auch innere. T täuscht ausdrücklich über den Besitz der Karten (äußere Tatsache) und über seinen Willen zu liefern (innere Tatsache) (+).
2. Irrtum = Fehlvorstellung über Tatsachen. O hatte Zweifel. Nach h.M. genügt es, dass er die behauptete Tatsache für möglicherweise wahr hält und deshalb verfügt; das Strafrecht schützt auch Leichtgläubige. Gegenansicht: Wer konkrete Zweifel hat und sich nicht absichert, sei nicht schutzwürdig. Dagegen sprechen Wortlaut und Zweck. Irrtum (+).
3. Vermögensverfügung = jedes Handeln, Dulden oder Unterlassen, das sich unmittelbar vermögensmindernd auswirkt: Überweisung (+), durch den Irrtum verursacht (+).
4. Vermögensschaden: Gesamtsaldierung vor und nach der Verfügung. 240 € sind weg, der Anspruch gegen T, der weder liefern noch zurückzahlen will, ist wertlos. Schaden 240 € (+).
II. Subjektiver Tatbestand
1. Vorsatz (+).
2. Absicht rechtswidriger Bereicherung: T will das Geld behalten. Stoffgleich, denn sein Vorteil ist die Kehrseite des Schadens (+). Kein Anspruch auf das Geld, rechtswidrig und vom Vorsatz umfasst (+).
III. Rechtswidrigkeit, Schuld (+).
Schwerpunkt: Irrtum trotz Zweifeln, Schaden.
Ergebnis: strafbar nach § 263 I StGB.
Typische Fehler: Irrtum wegen des Misstrauens vorschnell verneint, Verfügung und Schaden zusammengezogen, innere Tatsache übersehen, Stoffgleichheit vergessen.`,
  },
  {
    id: "stgb-urkunde-attest",
    titel: "Aus der 3 wird eine 8",
    rechtsgebiet: "Strafrecht – Urkundendelikte",
    schwierigkeit: "fortgeschritten",
    konzepte: ["urkunde"],
    sachverhalt:
      "S hat am 8. Juni eine Klausur versäumt. Von einer Erkältung in der Woche davor besitzt sie noch ein ärztliches Attest, das ihr Prüfungsunfähigkeit für den 3. Juni bescheinigt.\nMit einem schwarzen Stift macht sie aus der 3 eine 8 und gibt das Original im Prüfungsamt ab, damit ihr der Fehlversuch erspart bleibt. Dort fällt niemandem etwas auf.\nAbwandlung: S lässt das Original unverändert, ändert das Datum nur auf einer Fotokopie und gibt diese ab. Dass es eine Kopie ist, sieht man sofort.",
    fallfrage:
      "Hat sich S im Ausgangsfall und in der Abwandlung nach § 267 I StGB strafbar gemacht? §§ 277 bis 279 StGB sind nicht zu prüfen.",
    loesungsskizze: `Ausgangsfall: § 267 I StGB
I. Objektiver Tatbestand
1. Urkunde = verkörperte menschliche Gedankenerklärung (Perpetuierungsfunktion), die zum Beweis im Rechtsverkehr geeignet und bestimmt ist (Beweisfunktion) und ihren Aussteller erkennen lässt (Garantiefunktion). Das Attest ist eine schriftliche Erklärung des Arztes, beweist die Prüfungsunfähigkeit und nennt ihn als Aussteller (+). Es ist echt, denn die Erklärung stammt vom Arzt.
2. Verfälschen einer echten Urkunde (Var. 2) = nachträgliche Veränderung der Beweisrichtung, sodass der Eindruck entsteht, der Aussteller habe die Erklärung so abgegeben. Aus dem 3. wird der 8. Juni, scheinbar vom Arzt bescheinigt (+).
3. Gebrauchen (Var. 3) = der Wahrnehmung des zu Täuschenden zugänglich machen: Abgabe im Prüfungsamt (+). Dass dort niemand etwas bemerkt, ist ohne Bedeutung.
II. Subjektiver Tatbestand: Vorsatz; zur Täuschung im Rechtsverkehr, das Prüfungsamt soll den Fehlversuch streichen (+).
III. Rechtswidrigkeit, Schuld (+).
Verfälschen und Gebrauchen nach einheitlichem Plan bilden eine Tat.
Ergebnis: (+).
Abwandlung: § 267 I StGB
1. Ist die Fotokopie eine Urkunde? Sie gibt nur wieder, was an anderer Stelle verkörpert ist, und lässt nicht erkennen, wer für die Richtigkeit der Wiedergabe einsteht. Als Kopie erkennbar, also nach h.M. keine Urkunde (-). Anders nur, wenn sie als angebliches Original auftreten soll.
2. Verfälschen einer echten Urkunde: Das Original blieb unverändert (-).
3. Gebrauchen einer verfälschten Urkunde durch Vorlage einer Kopie: setzt voraus, dass es ein unechtes oder verfälschtes Original gibt (-).
Ergebnis: (-).
Schwerpunkt: Urkundenbegriff und seine drei Funktionen.
Ergebnis: Ausgangsfall strafbar nach § 267 I Var. 2 und 3 StGB, Abwandlung nicht.
Typische Fehler: Urkundenbegriff nur genannt, nicht subsumiert; unechte Urkunde und inhaltlich falsche Erklärung (schriftliche Lüge) verwechselt; Fotokopie pauschal als Urkunde behandelt; Täuschungserfolg verlangt.`,
  },
];
