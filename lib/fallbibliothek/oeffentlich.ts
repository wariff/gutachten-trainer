import type { FallEintrag } from "../faelle";

export const OEFFENTLICH: FallEintrag[] = [
  {
    id: "oer-versammlung",
    titel: "Die spontane Demo",
    rechtsgebiet: "Öffentliches Recht – Grundrechte",
    schwierigkeit: "fortgeschritten",
    konzepte: ["versammlung_schutzbereich", "grundrechtseingriff", "verhaeltnismaessigkeit"],
    sachverhalt:
      "Studierende, alle deutsche Staatsangehörige, versammeln sich spontan vor dem Rathaus, um gegen eine kurzfristig beschlossene Gebührenerhöhung zu protestieren. Eine Anmeldung erfolgte nicht.\nDie Polizei löst die friedliche Versammlung allein wegen der fehlenden Anmeldung auf.",
    fallfrage: "Ist die Versammlungsfreiheit (Art. 8 I GG) der Studierenden verletzt?",
    loesungsskizze: `Art. 8 I GG
1. Schutzbereich
 a) Persönlich: Deutsche (+).
 b) Sachlich: Versammlung = örtliche Zusammenkunft mehrerer Personen zur gemeinschaftlichen, auf die Teilhabe an der öffentlichen Meinungsbildung gerichteten Erörterung oder Kundgebung: Protest gegen Gebühren (+). Friedlich und ohne Waffen (+).
2. Eingriff: Auflösung = klassischer Eingriff (+).
3. Rechtfertigung
 a) Schranke: Gesetzesvorbehalt für Versammlungen unter freiem Himmel, Art. 8 II GG. Rechtsgrundlage: § 15 III VersG oder das Versammlungsgesetz des Landes; danach kann eine nicht angemeldete Versammlung aufgelöst werden. Anmeldepflicht: § 14 I VersG, 48 Stunden vor Bekanntgabe.
 b) Anwendung im Einzelfall, Auslegung im Licht des Art. 8 I GG (BVerfGE 69, 315, Brokdorf): Spontanversammlungen entstehen aus aktuellem Anlass ohne Veranstalter und Vorlauf; eine Anmeldung ist gar nicht möglich, die Pflicht entfällt. Das bloße Fehlen der Anmeldung rechtfertigt auch sonst keine schematische Auflösung.
 c) Verhältnismäßigkeit: Eine unmittelbare Gefahr für die öffentliche Sicherheit ist nicht ersichtlich, die Auflösung ist das schärfste Mittel; mildere wie Kontakt oder Auflagen kamen in Betracht (-).
Schwerpunkt: Spontanversammlung und Anmeldepflicht.
Ergebnis: Verletzung (+).
Typische Fehler: Spontanversammlung übersehen, Verhältnismäßigkeit nur behauptet, Schutzbereich ohne Definition, Ermessen („kann“) im Versammlungsgesetz nicht beachtet.`,
  },
  {
    id: "oer-handlungsfreiheit-helm",
    titel: "Die Helmpflicht",
    rechtsgebiet: "Öffentliches Recht – Grundrechte",
    schwierigkeit: "anfaenger",
    konzepte: ["handlungsfreiheit", "grundrechtseingriff", "verhaeltnismaessigkeit"],
    sachverhalt:
      "Der Bundestag beschließt ein Gesetz, das formell ordnungsgemäß zustande kommt: Wer Pedelec fährt, muss einen Helm tragen, sonst droht ein Bußgeld von 25 €.\nBegründet wird das mit der steigenden Zahl schwerer Kopfverletzungen und der Belastung von Rettungsdiensten und Krankenkassen.\nA fährt jeden Tag mit dem Pedelec zur Arbeit. Er findet Helme lästig und meint, es gehe den Staat nichts an, wenn er nur sich selbst gefährde.",
    fallfrage: "Verletzt die Helmpflicht A in einem Grundrecht?",
    loesungsskizze: `I. Einschlägiges Grundrecht: Spezielle Freiheitsrechte sind nicht betroffen. Art. 12 I GG (-), der Arbeitsweg gehört nicht zur Berufstätigkeit und der Helm hat keinen Berufsbezug. Es bleibt die allgemeine Handlungsfreiheit, Art. 2 I GG, als Auffanggrundrecht.
II. Schutzbereich: Nach h.M. jedes menschliche Tun und Unterlassen, nicht nur der Kern der Persönlichkeit. Auch Fahren ohne Helm und Selbstgefährdung sind geschützt (+).
III. Eingriff: Gebot mit Bußgeld, klassischer Eingriff (+).
IV. Rechtfertigung
1. Schranke: verfassungsmäßige Ordnung = alle Rechtsnormen, die formell und materiell mit der Verfassung vereinbar sind.
2. Formelle Verfassungsmäßigkeit: laut Sachverhalt (+).
3. Materielle Verfassungsmäßigkeit: Verhältnismäßigkeit
 a) Legitimer Zweck: Schutz vor schweren Verletzungen. Reiner Schutz eines Menschen vor sich selbst wäre heikel; hier geht es auch um Rettungsdienste, die für andere fehlen, und um die Kosten der Solidargemeinschaft (+).
 b) Geeignet: Helme verringern die Zahl und Schwere von Kopfverletzungen (+).
 c) Erforderlich: Aufklärung und Werbung sind milder, aber nicht gleich wirksam (+).
 d) Angemessen: geringe Belastung (Tragekomfort, 25 €) gegen Leben und Gesundheit (Art. 2 II 1 GG) und eine funktionierende Rettung (+).
Schwerpunkt: Verhältnismäßigkeit, darin der legitime Zweck.
Ergebnis: Eingriff gerechtfertigt, keine Verletzung.
Typische Fehler: Art. 2 I GG vor spezielleren Grundrechten geprüft, „verfassungsmäßige Ordnung“ zu eng verstanden, Zweck und Angemessenheit nur behauptet, Argument der Selbstgefährdung nicht aufgegriffen.`,
  },
  {
    id: "oer-meinungsfreiheit-freibad",
    titel: "Das geschlossene Freibad",
    rechtsgebiet: "Öffentliches Recht – Grundrechte",
    schwierigkeit: "fortgeschritten",
    konzepte: ["meinungsfreiheit", "grundrechtseingriff", "verhaeltnismaessigkeit"],
    sachverhalt:
      "Auf Vorschlag von Bürgermeister B schließt die Stadt ihr einziges Freibad.\nA kommentiert den Zeitungsbericht darüber im Internet: „Wer so etwas vorschlägt, hat im Rathaus nichts verloren. B ist eine glatte Fehlbesetzung und hat von Jugendpolitik keinen blassen Schimmer.“\nDas Strafgericht verurteilt A wegen Beleidigung (§ 185 StGB) zu einer Geldstrafe. In den Gründen heißt es dazu nur, die Äußerung verletze B in seiner Ehre und sei deshalb strafbar. Rechtsmittel bleiben erfolglos.",
    fallfrage: "Verletzt die Verurteilung A in seinem Grundrecht aus Art. 5 I 1 GG?",
    loesungsskizze: `I. Schutzbereich: Meinung = Äußerung, die durch Elemente der Stellungnahme, des Dafürhaltens geprägt ist, unabhängig davon, ob sie begründet, scharf oder verletzend ist. „Fehlbesetzung“, „keinen blassen Schimmer“: Werturteile, kein beweisbarer Tatsachenkern (+). Meinungsfreiheit gilt für jeden, auch im Internet (+).
II. Eingriff: strafgerichtliche Verurteilung (+).
III. Rechtfertigung
1. Schranke: Art. 5 II GG, allgemeine Gesetze und Recht der persönlichen Ehre. § 185 StGB richtet sich nicht gegen eine bestimmte Meinung, sondern schützt die Ehre schlechthin (+). Verfassungsmäßigkeit des § 185 StGB (+), knapp.
2. Anwendung im Einzelfall. Prüfungsmaßstab: nur spezifisches Verfassungsrecht, das Bundesverfassungsgericht ist keine Superrevisionsinstanz. Wechselwirkungslehre: § 185 StGB ist selbst im Licht der Meinungsfreiheit auszulegen.
 a) Grundsatz: Abwägung zwischen Meinungsfreiheit und Ehre im konkreten Fall, im Strafrecht über § 193 StGB (Wahrnehmung berechtigter Interessen).
 b) Ausnahmsweise entbehrlich bei Angriff auf die Menschenwürde, Formalbeleidigung oder Schmähkritik. Schmähkritik liegt nur vor, wenn die Herabsetzung der Person jeden Sachbezug verdrängt. Hier geht es erkennbar um die Schließung des Freibads (-).
 c) Eine Abwägung war also nötig, das Gericht hat keine vorgenommen. Schon das ist ein Verfassungsverstoß.
 d) Ergebnis der Abwägung: Machtkritik an einem Amtsträger zu einem öffentlichen Thema, zugespitzt, aber ohne Angriff auf die Privatsphäre; B hat sich der öffentlichen Auseinandersetzung gestellt. Meinungsfreiheit überwiegt.
Schwerpunkt: Schmähkritik und Abwägung.
Ergebnis: Verletzung (+).
Typische Fehler: scharfe Kritik aus dem Schutzbereich ausgeschlossen, Schmähkritik zu weit verstanden, Wechselwirkungslehre genannt, aber nicht angewendet, fehlende Abwägung des Gerichts übersehen.`,
  },
  {
    id: "oer-berufsfreiheit-fahrschule",
    titel: "Zu viele Fahrschulen",
    rechtsgebiet: "Öffentliches Recht – Grundrechte",
    schwierigkeit: "fortgeschritten",
    konzepte: ["berufsfreiheit", "grundrechtseingriff", "verhaeltnismaessigkeit"],
    sachverhalt:
      "Ein neues Bundesgesetz bestimmt: Eine Fahrschule darf nur noch eröffnen, wer nachweist, dass dafür im Landkreis ein Bedarf besteht. So sollen die vorhandenen Betriebe vor Konkurrenz geschützt und damit die Qualität der Ausbildung gesichert werden.\nF ist Deutsche und erfüllt alle fachlichen Voraussetzungen. Trotzdem darf sie nicht eröffnen, weil es im Landkreis schon genug Fahrschulen gibt.\nDas Gesetz ist formell verfassungsgemäß.",
    fallfrage: "Verletzt die Bedarfsregelung F in ihrem Grundrecht aus Art. 12 I GG?",
    loesungsskizze: `I. Schutzbereich
1. Persönlich: F ist Deutsche (+).
2. Sachlich: Beruf = auf Dauer angelegte Tätigkeit, die der Schaffung und Erhaltung einer Lebensgrundlage dient (+). Art. 12 I GG schützt Berufswahl und Berufsausübung als einheitliches Grundrecht.
II. Eingriff: Das Verbot, ohne Bedarfsnachweis zu eröffnen, regelt den Berufszugang gezielt und unmittelbar (+).
III. Rechtfertigung
1. Schranke: Der Regelungsvorbehalt des Art. 12 I 2 GG gilt wegen des einheitlichen Schutzbereichs auch für die Berufswahl.
2. Verhältnismäßigkeit, geordnet nach der Drei-Stufen-Lehre
 a) Einordnung: Stufe 1 regelt das Wie (Berufsausübung), Stufe 2 knüpft an persönliche Eigenschaften an, etwa Prüfungen (subjektive Zulassung), Stufe 3 an Umstände, die der Einzelne nicht beeinflussen kann (objektive Zulassung). Der Bedarf liegt außerhalb des Einflusses der F: Stufe 3. Zulässig nur zur Abwehr nachweisbarer oder höchstwahrscheinlicher schwerer Gefahren für ein überragend wichtiges Gemeinschaftsgut.
 b) Legitimer Zweck: Schutz vorhandener Betriebe vor Konkurrenz ist für sich kein legitimer Zweck. Gute Ausbildung und damit Verkehrssicherheit (+).
 c) Geeignet: zweifelhaft, ob weniger Wettbewerb die Ausbildung verbessert; mit dem Einschätzungsspielraum des Gesetzgebers noch vertretbar.
 d) Erforderlich: fachliche Anforderungen, Prüfungen und Kontrollen der Fahrschulen sind milder und mindestens gleich wirksam (-).
 e) Jedenfalls nicht angemessen: Schwere Gefahren durch zusätzliche Fahrschulen sind nicht nachgewiesen (-).
Schwerpunkt: Einordnung in die Stufen und Erforderlichkeit.
Ergebnis: Verletzung (+).
Typische Fehler: Bedarfsprüfung als subjektive Zulassungsvoraussetzung eingeordnet, Konkurrenzschutz als legitimen Zweck hingenommen, Drei-Stufen-Lehre neben statt innerhalb der Verhältnismäßigkeit geprüft, Deutschengrundrecht nicht angesprochen.`,
  },
  {
    id: "oer-kunstfreiheit-roman",
    titel: "Der Ex-Freund im Roman",
    rechtsgebiet: "Öffentliches Recht – Grundrechte",
    schwierigkeit: "examen",
    konzepte: ["kunstfreiheit", "grundrechtseingriff", "verhaeltnismaessigkeit"],
    sachverhalt:
      "Autorin S veröffentlicht einen Roman über das Ende einer Liebe.\nDie Hauptfigur Jonas hat den seltenen Beruf, den Wohnort und die auffällige Narbe ihres früheren Partners P. Freunde und Kollegen erkennen P sofort. Das Buch schildert intime Einzelheiten der Beziehung und eine schwere Krankheit, über die P nie öffentlich gesprochen hat.\nP klagt vor den Zivilgerichten und erreicht, dass der Roman nicht mehr verbreitet werden darf. S verweist auf das Vorwort, in dem steht, alles sei frei erfunden.",
    fallfrage: "Verletzt das Verbot S in ihrer Kunstfreiheit (Art. 5 III 1 GG)?",
    loesungsskizze: `I. Schutzbereich
1. Kunst: formaler Kunstbegriff (Werktyp Roman), materialer Kunstbegriff (freie schöpferische Gestaltung, in der Eindrücke und Erlebnisse zur Anschauung gebracht werden), offener Kunstbegriff (vielfältige Deutbarkeit). Nach allen (+), kein Streitentscheid.
2. Geschützt sind Werkbereich (Schreiben) und Wirkbereich (Verbreiten) (+).
II. Eingriff: gerichtliches Verbreitungsverbot; die Zivilgerichte sind nach Art. 1 III GG gebunden (+).
III. Rechtfertigung
1. Schranke: Art. 5 III GG hat keinen Gesetzesvorbehalt, Art. 5 II GG gilt nicht entsprechend. Nur verfassungsimmanente Schranken: allgemeines Persönlichkeitsrecht des P, Art. 2 I in Verbindung mit Art. 1 I GG, umgesetzt durch §§ 1004 I 2, 823 I BGB analog.
2. Praktische Konkordanz, kunstspezifische Betrachtung
 a) Vermutung für die Fiktionalität eines Romans; Leser dürfen nicht jede Schilderung für wahr halten.
 b) Je stärker Figur und reale Person übereinstimmen, desto schwerer wiegt die Beeinträchtigung. Und je mehr besonders geschützte Bereiche betroffen sind, desto stärker muss verfremdet werden.
 c) Hier: P ist für viele erkennbar (Beruf, Wohnort, Narbe). Betroffen sind Intimsphäre und Gesundheit. Das Vorwort ändert wenig, denn die Leser im Umfeld können Erfundenes und Erlebtes nicht trennen, und S verfremdet gerade nicht.
 d) Verhältnismäßigkeit des vollständigen Verbots: Schwärzung oder Änderung einzelner Stellen als milderes Mittel? Wenn die Passagen das Buch tragen, ist es nicht Aufgabe der Gerichte, einen neuen Text zu schreiben. Gegenargument: Ein Totalverbot trifft die Kunstfreiheit am härtesten und müsste letztes Mittel sein.
Schwerpunkt: verfassungsimmanente Schranken und Abwägung nach der Je-desto-Formel.
Ergebnis: Persönlichkeitsrecht überwiegt, keine Verletzung (a.A. mit guter Begründung vertretbar, vor allem beim Totalverbot).
Typische Fehler: Schranke des Art. 5 II GG angewendet, Kunstbegriff nicht oder zu lang erörtert, Wirkbereich übersehen, Abwägung ohne die konkreten Merkmale des Falls.`,
  },
  {
    id: "oer-gesetzgebung-ladenschluss",
    titel: "Einkaufen bis Mitternacht",
    rechtsgebiet: "Öffentliches Recht – Staatsorganisationsrecht",
    schwierigkeit: "anfaenger",
    konzepte: ["gesetzgebungskompetenz", "gesetzgebungsverfahren"],
    sachverhalt:
      "Der Bundestag beschließt mit großer Mehrheit ein Gesetz, nach dem Geschäfte in ganz Deutschland von Montag bis Samstag bis 24 Uhr öffnen dürfen.\nIn der Begründung heißt es, der Handel gehöre zum Recht der Wirtschaft, und unterschiedliche Öffnungszeiten in den Ländern verwirrten die Kundschaft.\nEingebracht hat den Entwurf die Bundesregierung, nachdem der Bundesrat dazu Stellung nehmen konnte. Nach dem Gesetzesbeschluss ruft der Bundesrat den Vermittlungsausschuss nicht an. Das Gesetz wird gegengezeichnet, vom Bundespräsidenten ausgefertigt und im Bundesgesetzblatt verkündet.",
    fallfrage: "Ist das Gesetz formell verfassungsgemäß?",
    loesungsskizze: `I. Gesetzgebungskompetenz
1. Grundsatz: Länder, Art. 30, 70 I GG. Der Bund braucht einen Kompetenztitel.
2. Ausschließliche Gesetzgebung, Art. 71, 73 I GG (-).
3. Konkurrierende Gesetzgebung, Art. 72, 74 I Nr. 11 GG: „Recht der Wirtschaft“ umfasst den Handel, aber ausdrücklich „ohne das Recht des Ladenschlusses“. Öffnungszeiten von Geschäften sind genau das. Der Titel trägt nicht (-). Auf die Erforderlichkeit nach Art. 72 II GG kommt es deshalb nicht mehr an.
4. Ungeschriebene Kompetenzen (Natur der Sache, Sachzusammenhang, Annex): Es genügt nicht, dass eine einheitliche Regelung praktisch wäre (-).
5. Art. 125a I GG lässt altes Bundesrecht zum Ladenschluss fortgelten, gibt dem Bund aber keine Befugnis für neue Regelungen in der Sache (nur für gute Bearbeitungen).
Der Bund ist nicht zuständig.
II. Verfahren (im Gutachten trotzdem kurz prüfen)
1. Einleitung: Vorlage der Bundesregierung, zuvor Zuleitung an den Bundesrat, Art. 76 I, II GG (+).
2. Beschluss des Bundestages, Art. 77 I 1 GG (+).
3. Bundesrat: Zustimmung nur, wo das Grundgesetz sie anordnet; hier nicht. Einspruchsgesetz. Der Bundesrat hat den Vermittlungsausschuss nicht angerufen, das Gesetz ist nach Art. 78 GG zustande gekommen (+).
III. Form: Gegenzeichnung, Ausfertigung, Verkündung, Art. 82 I 1 GG (+).
Schwerpunkt: Art. 74 I Nr. 11 GG vollständig lesen.
Ergebnis: formell verfassungswidrig, weil dem Bund die Gesetzgebungskompetenz fehlt.
Typische Fehler: Art. 74 I Nr. 11 GG nur bis „Handel“ gelesen, Zweckmäßigkeit mit Zuständigkeit verwechselt, Grundrechte (materielle Fragen) in die formelle Prüfung gezogen, Zustimmungs- und Einspruchsgesetz nicht unterschieden.`,
  },
  {
    id: "oer-verwaltungsakt-gaststaette",
    titel: "Die Sperrstunde",
    rechtsgebiet: "Öffentliches Recht – Verwaltungsrecht",
    schwierigkeit: "anfaenger",
    konzepte: ["verwaltungsakt"],
    sachverhalt:
      "Die zuständige Behörde ordnet gegenüber Wirt W per Bescheid an, dass seine Gaststätte wegen wiederholter Lärmbeschwerden ab sofort um 23 Uhr schließen muss.\nW möchte wissen, wie er sich wehren kann und ob er überhaupt durch einen Verwaltungsakt betroffen ist.",
    fallfrage: "Handelt es sich bei der Anordnung um einen Verwaltungsakt im Sinne von § 35 S. 1 VwVfG?",
    loesungsskizze: `§ 35 S. 1 VwVfG, Merkmale einzeln:
1. Behörde = jede Stelle, die Aufgaben der öffentlichen Verwaltung wahrnimmt, § 1 IV VwVfG (+).
2. Hoheitliche Maßnahme = einseitiges Handeln mit Erklärungsgehalt, nicht im Wege eines Vertrags: Anordnung per Bescheid (+).
3. Auf dem Gebiet des öffentlichen Rechts: Grundlage sind Normen des Gaststätten- und Immissionsschutzrechts, die nur den Staat berechtigen (Sonderrechtslehre) (+).
4. Regelung = Maßnahme, die auf die Setzung einer Rechtsfolge gerichtet ist: W muss um 23 Uhr schließen; mehr als ein bloßer Hinweis oder eine Auskunft (+).
5. Einzelfall: konkret-individuell, denn W und seine Gaststätte sind betroffen; Abgrenzung zur Rechtsnorm (+).
6. Unmittelbare Rechtswirkung nach außen: Die Rechtsfolge trifft W, der außerhalb der Verwaltung steht (+).
Folge für den Rechtsschutz (nur ein Satz, nicht gefragt): Widerspruch, soweit im Land vorgesehen, und Anfechtungsklage, § 42 I Alt. 1 VwGO; bei Anordnung der sofortigen Vollziehung Eilantrag nach § 80 V VwGO.
Schwerpunkt: Regelung und Außenwirkung.
Ergebnis: Verwaltungsakt (+).
Typische Fehler: Merkmale nur aufgezählt und nicht definiert, Regelung vom bloßen Hinweis nicht abgegrenzt, Allgemeinverfügung (§ 35 S. 2 VwVfG) unnötig breit erörtert, Rechtmäßigkeit geprüft, obwohl nicht gefragt.`,
  },
  {
    id: "oer-ermessen-infostand",
    titel: "Kein Platz für den Verein",
    rechtsgebiet: "Öffentliches Recht – Verwaltungsrecht",
    schwierigkeit: "fortgeschritten",
    konzepte: ["verwaltungsakt", "ermessen"],
    sachverhalt:
      "Der Verein V möchte am Samstag auf dem Marktplatz der Stadt S einen Infostand zum Radverkehr aufbauen.\nNach dem Straßengesetz des Landes braucht er dafür eine Sondernutzungserlaubnis, über die die Stadt nach Ermessen entscheidet. Solche Stände lässt sie seit Jahren zu, solange die Rettungswege frei bleiben. Auch an diesem Samstag sind noch Plätze frei.\nDen Antrag des V lehnt die Stadt trotzdem ab: Die verkehrspolitischen Ziele des Vereins seien überzogen und passten nicht zur Linie der Stadt.",
    fallfrage: "Ist die Ablehnung rechtmäßig, und kann V die Erlaubnis verlangen?",
    loesungsskizze: `A. Rechtmäßigkeit der Ablehnung
I. Rechtsgrundlage: Vorschrift des Landesstraßengesetzes über die Sondernutzung (Ermessen).
II. Formell: Zuständigkeit, Begründung nach § 39 I VwVfG (+). Eine Anhörung nach § 28 I VwVfG ist bei Ablehnung eines Antrags nach der Rechtsprechung nicht nötig, weil nicht in bestehende Rechte eingegriffen wird. (Es gilt jeweils das inhaltsgleiche Verfahrensgesetz des Landes.)
III. Materiell
1. Sondernutzung: Der Stand geht über den Gemeingebrauch hinaus (+), Erlaubnis nötig.
2. Ermessen, § 40 VwVfG; gerichtlich nur auf Fehler überprüfbar, § 114 S. 1 VwGO.
 a) Nichtgebrauch (-), die Stadt hat eine Entscheidung getroffen.
 b) Fehlgebrauch: Die Behörde muss sich am Zweck der Ermächtigung ausrichten. Bei der Sondernutzung sind das straßenbezogene Gründe: Sicherheit und Leichtigkeit des Verkehrs, Rettungswege, Ausgleich zwischen verschiedenen Nutzern. Die politischen Ziele des Vereins sind eine sachfremde Erwägung; zugleich verletzt die Stadt ihre Pflicht, Meinungen gleich zu behandeln, Art. 3 I und Art. 5 I 1 GG (+).
Ergebnis A: Ablehnung rechtswidrig.
B. Anspruch des V auf die Erlaubnis
1. Grundsätzlich nur Anspruch auf ermessensfehlerfreie Entscheidung.
2. Ermessensreduzierung auf null, wenn jede andere Entscheidung fehlerhaft wäre: Selbstbindung der Verwaltung durch ständige Praxis in Verbindung mit Art. 3 I GG. Stände werden zugelassen, wenn Rettungswege frei bleiben; ein sachlicher Grund für eine Abweichung fehlt, Plätze sind frei (+).
Ergebnis B: Anspruch (+). Klageart: Verpflichtungsklage, § 42 I Alt. 2 VwGO; ohne Reduzierung nur Bescheidungsurteil, § 113 V 2 VwGO.
Schwerpunkt: Ermessensfehlgebrauch und Selbstbindung.
Ergebnis: Ablehnung rechtswidrig, V kann die Erlaubnis verlangen.
Typische Fehler: eigenes Ermessen an die Stelle der Behörde gesetzt, Ermessensfehler nicht benannt, Anspruch auf Erlaubnis und Anspruch auf fehlerfreie Entscheidung nicht getrennt, Selbstbindung ohne Art. 3 I GG begründet.`,
  },
  {
    id: "oer-ruecknahme-zuschuss",
    titel: "Der Zuschuss für den Backofen",
    rechtsgebiet: "Öffentliches Recht – Verwaltungsrecht",
    schwierigkeit: "examen",
    konzepte: ["verwaltungsakt", "ruecknahme_va", "ermessen"],
    sachverhalt:
      "Bäckerin B beantragt beim zuständigen Bundesamt einen Zuschuss von 8.000 € für einen sparsamen Backofen. Nach dem einschlägigen Bundesgesetz bekommen ihn nur Betriebe mit höchstens zehn Beschäftigten.\nB gibt im Antrag richtig an, dass sie zwölf Personen beschäftigt. Der Sachbearbeiter übersieht das und bewilligt den Zuschuss.\nB kauft den Ofen und gibt dafür das ganze Geld aus. Von der Grenze wusste sie nichts; weder das Antragsformular noch der Bescheid erwähnen sie.\nEin halbes Jahr nach der Auszahlung fällt der Fehler auf. Das Bundesamt hört B an und nimmt den Bescheid kurz darauf rückwirkend zurück.",
    fallfrage: "Ist die Rücknahme des Bewilligungsbescheids rechtmäßig?",
    loesungsskizze: `I. Rechtsgrundlage: § 48 I VwVfG, denn der Bescheid könnte rechtswidrig sein. § 49 VwVfG gilt für rechtmäßige Verwaltungsakte. Bundesbehörde, also VwVfG des Bundes, § 1 I VwVfG.
II. Formelle Rechtmäßigkeit: Zuständigkeit (+), Anhörung, § 28 I VwVfG (+).
III. Materielle Rechtmäßigkeit
1. Rechtswidriger Verwaltungsakt: Bewilligung = Verwaltungsakt (+). Rechtswidrig, weil der Betrieb mit zwölf Beschäftigten die gesetzliche Grenze überschreitet (+).
2. Begünstigend, § 48 I 2 VwVfG: Rücknahme nur nach den Absätzen 2 bis 4. Einmalige Geldleistung: § 48 II VwVfG.
3. Vertrauensschutz, § 48 II 1 VwVfG
 a) Vertrauen auf den Bestand: B hat den Ofen gekauft (+).
 b) Ausschluss nach § 48 II 3 VwVfG? Nr. 1 keine Täuschung (-). Nr. 2 Angaben waren richtig und vollständig (-). Nr. 3 Kenntnis oder grob fahrlässige Unkenntnis der Rechtswidrigkeit: Formular und Bescheid nennen die Grenze nicht, B musste sie nicht kennen (-).
 c) Regelfall des § 48 II 2 VwVfG: Leistung verbraucht oder Vermögensdisposition getroffen, die nur unter unzumutbaren Nachteilen rückgängig zu machen ist: Kauf des Ofens (+).
 d) Abwägung mit dem öffentlichen Interesse an der Rücknahme (Gesetzmäßigkeit der Verwaltung, sparsamer Umgang mit Steuermitteln): Der Fehler liegt allein bei der Behörde, ein atypischer Fall ist nicht erkennbar. Vertrauen schutzwürdig (+).
 Der Bescheid darf nicht zurückgenommen werden.
4. Nur hilfsweise: Jahresfrist, § 48 IV 1 VwVfG, eingehalten; Ermessen, § 48 I 1 VwVfG.
Folge: Eine Erstattung nach § 49a I VwVfG scheidet aus.
Schwerpunkt: Vertrauensschutz nach § 48 II VwVfG, sauber in der Reihenfolge Vertrauen, Ausschluss, Regelfall, Abwägung.
Ergebnis: Rücknahme rechtswidrig.
Typische Fehler: Widerruf (§ 49 VwVfG) und Rücknahme verwechselt, § 48 II 3 VwVfG nach der Regelvermutung geprüft, Gesetzesverstoß genügen lassen, Jahresfrist als Schwerpunkt behandelt.`,
  },
  {
    id: "oer-anfechtungsklage-gewerbe",
    titel: "Die Steuerschulden",
    rechtsgebiet: "Öffentliches Recht – Verwaltungsrecht",
    schwierigkeit: "examen",
    konzepte: ["verwaltungsakt", "anfechtungsklage", "verhaeltnismaessigkeit"],
    sachverhalt:
      "U betreibt einen Montagebetrieb. Seit über zwei Jahren gibt er keine Steuererklärungen ab und schuldet dem Finanzamt 60.000 €. Vereinbarte Raten zahlt er nicht, ein Konzept für die Sanierung hat er nicht.\nNach Anhörung untersagt ihm die zuständige Behörde die Ausübung seines Gewerbes. Der Widerspruch bleibt erfolglos. Zwei Wochen nach Zustellung des Widerspruchsbescheids erhebt U Klage beim zuständigen Verwaltungsgericht.\nKurz vor der mündlichen Verhandlung bezahlt er alle Schulden und meint, damit sei die Untersagung hinfällig.",
    fallfrage: "Hat die Klage des U Erfolg?",
    loesungsskizze: `Die Klage hat Erfolg, soweit sie zulässig und begründet ist.
A. Zulässigkeit
1. Verwaltungsrechtsweg, § 40 I 1 VwGO: Streitentscheidend ist § 35 GewO, öffentlich-rechtlich, nichtverfassungsrechtlich (+).
2. Statthafte Klageart: Anfechtungsklage, § 42 I Alt. 1 VwGO; die Untersagung ist ein belastender Verwaltungsakt, § 35 S. 1 VwVfG (+).
3. Klagebefugnis, § 42 II VwGO: Adressat eines belastenden Verwaltungsakts, mögliche Verletzung von Art. 12 I GG, jedenfalls Art. 2 I GG (+).
4. Vorverfahren, §§ 68 ff. VwGO (+).
5. Klagefrist, § 74 I 1 VwGO: ein Monat nach Zustellung des Widerspruchsbescheids, zwei Wochen (+).
6. Übrige Voraussetzungen (§§ 61, 62, 78 VwGO) (+), knapp.
B. Begründetheit, § 113 I 1 VwGO: soweit der Verwaltungsakt rechtswidrig und U dadurch in seinen Rechten verletzt ist.
I. Rechtsgrundlage: § 35 I 1 GewO, gebundene Entscheidung („ist zu untersagen“).
II. Formell: Zuständigkeit, Anhörung, § 28 I VwVfG (+).
III. Materiell
1. Gewerbe = erlaubte, selbständige, auf Dauer und Gewinn angelegte Tätigkeit, die weder Urproduktion noch freier Beruf ist (+).
2. Unzuverlässig ist, wer nach dem Gesamteindruck seines Verhaltens nicht die Gewähr dafür bietet, sein Gewerbe künftig ordnungsgemäß zu betreiben. Hohe Steuerschulden, zwei Jahre keine Erklärungen, geplatzte Raten, kein Sanierungskonzept (+). Auf ein Verschulden kommt es nicht an.
3. Erforderlich zum Schutz der Allgemeinheit: Wer Abgaben dauerhaft schuldig bleibt, schadet ihr und verzerrt den Wettbewerb. Mildere Mittel (Ratenzahlung) sind gescheitert, verhältnismäßig (+).
4. Ändert die spätere Zahlung etwas? Maßgeblicher Zeitpunkt: Bei Verwaltungsakten mit Dauerwirkung sonst die letzte mündliche Verhandlung. Bei der Gewerbeuntersagung dagegen die letzte Behördenentscheidung, also der Widerspruchsbescheid, weil § 35 VI GewO für die Zeit danach ein eigenes Verfahren zur Wiedergestattung vorsieht. Die Zahlung bleibt außer Betracht.
Schwerpunkt: Unzuverlässigkeit und maßgeblicher Zeitpunkt.
Ergebnis: Klage zulässig, aber unbegründet. U muss die Wiedergestattung nach § 35 VI GewO beantragen.
Typische Fehler: maßgeblichen Zeitpunkt nicht erörtert, Ermessen geprüft, obwohl die Entscheidung gebunden ist, Zulässigkeit zu breit, Unzuverlässigkeit als Vorwurf statt als Prognose verstanden.`,
  },
];
