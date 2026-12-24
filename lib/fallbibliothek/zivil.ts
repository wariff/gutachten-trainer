import type { FallEintrag } from "../faelle";

export const ZIVIL: FallEintrag[] = [
  {
    id: "bgb-kaufvertrag-fahrrad",
    titel: "Das Fahrrad",
    rechtsgebiet: "Zivilrecht – BGB AT",
    schwierigkeit: "anfaenger",
    konzepte: ["willenserklaerung", "rechtsbindungswille", "angebot_annahme", "gutachtenstil"],
    sachverhalt:
      "A bietet B per WhatsApp sein gebrauchtes Fahrrad für 300 € an. B antwortet: „Abgemacht, ich hole es morgen.“\nAm nächsten Tag will A das Rad nicht mehr hergeben, weil C ihm 400 € geboten hat.",
    fallfrage: "Kann B von A die Übereignung und Übergabe des Fahrrads verlangen?",
    loesungsskizze: `Anspruch B gegen A aus § 433 I 1 BGB.
I. Anspruch entstanden: wirksamer Kaufvertrag = zwei übereinstimmende, mit Bezug aufeinander abgegebene Willenserklärungen, Angebot und Annahme (§§ 145 ff. BGB).
1. Angebot des A: WhatsApp-Nachricht; Rechtsbindungswille nach objektivem Empfängerhorizont, §§ 133, 157 BGB (+); essentialia negotii (Kaufsache, Preis, Parteien) bestimmt (+). Zugang unter Abwesenden, § 130 I 1 BGB (+). Folge: A ist an den Antrag gebunden, § 145 BGB.
2. Annahme des B: „Abgemacht“ = vorbehaltlose Zustimmung (+); Zugang und Rechtzeitigkeit, § 147 II BGB (+).
3. Keine Wirksamkeitshindernisse, insbesondere kein Formzwang.
II. Anspruch nicht untergegangen: Der Sinneswandel des A ist kein Widerruf nach § 130 I 2 BGB, weil dieser vorher oder gleichzeitig zugehen müsste. Das bessere Angebot des C ist ein unbeachtliches Motiv, kein Anfechtungsgrund. Keine Unmöglichkeit, § 275 I BGB: A hat das Rad noch.
III. Anspruch durchsetzbar (+), aber nur Zug um Zug gegen Zahlung der 300 €, §§ 320, 322 BGB.
Schwerpunkt: Angebot und Annahme sauber definieren und subsumieren; II. und III. knapp.
Ergebnis: Anspruch (+).
Typische Fehler: Urteilsstil, Prüfung ohne Anspruchsgrundlage, fehlende Definition der Willenserklärung, Bindung an den Antrag (§ 145 BGB) übersehen.`,
  },
  {
    id: "bgb-minderjaehriger-handy",
    titel: "Der Taschengeld-Kauf",
    rechtsgebiet: "Zivilrecht – BGB AT",
    schwierigkeit: "fortgeschritten",
    konzepte: ["beschraenkte_geschaeftsfaehigkeit", "taschengeldparagraph", "angebot_annahme"],
    sachverhalt:
      "Der 16-jährige M kauft ohne Wissen seiner Eltern im Elektronikmarkt des V ein Smartphone für 600 € und bezahlt es mit Geld, das er über ein Jahr aus seinem Taschengeld angespart hat.\nAls die Eltern davon erfahren, sind sie empört und verlangen von V die Rückzahlung des Kaufpreises.",
    fallfrage: "Ist zwischen M und V ein wirksamer Kaufvertrag zustande gekommen?",
    loesungsskizze: `Wirksamer Kaufvertrag, § 433 BGB?
I. Einigung: Angebot und Annahme (+).
II. Wirksamkeit: M ist 16 und damit beschränkt geschäftsfähig, §§ 2, 106 BGB.
1. Lediglich rechtlich vorteilhaft, § 107 BGB (-): Der Vertrag verpflichtet M zur Zahlung (§ 433 II BGB). Auf den wirtschaftlichen Vorteil kommt es nicht an.
2. Ausdrückliche Einwilligung der Eltern, § 183 S. 1 BGB (-).
3. Einwilligung durch Überlassung von Mitteln, § 110 BGB (nach h.M. Sonderfall der konkludenten Einwilligung):
 a) vertragsmäßige Leistung vollständig bewirkt: 600 € bar gezahlt, kein Ratenkauf (+).
 b) mit Mitteln, die zur freien Verfügung überlassen wurden: Taschengeld, auch angespartes, grundsätzlich (+).
 c) Grenze durch Auslegung des Überlassungszwecks: Deckt die freie Verfügung auch eine einmalige Anschaffung für 600 €? Dafür: selbst gespart, für einen 16-Jährigen übliche Sache, kein gefährlicher Gegenstand. Dagegen: ungewöhnlich hoher Betrag, die Eltern missbilligen den Kauf. Beide Ergebnisse vertretbar, die Argumentation entscheidet.
4. Nur wenn § 110 BGB verneint wird: schwebend unwirksam, § 108 I BGB; das Rückzahlungsverlangen enthält die Verweigerung der Genehmigung, der Vertrag ist endgültig unwirksam.
Schwerpunkt: § 110 BGB und die Auslegung des Überlassungszwecks.
Ergebnis: je nach Argumentation zu § 110 BGB vertretbar.
Typische Fehler: § 110 BGB nicht als Fall der Einwilligung verstanden, § 107 BGB übersprungen, wirtschaftlichen statt rechtlichen Vorteil geprüft, Kaufvertrag und Übereignung des Geldes vermischt.`,
  },
  {
    id: "bgb-anfechtung-zahlendreher",
    titel: "Der Zahlendreher",
    rechtsgebiet: "Zivilrecht – BGB AT",
    schwierigkeit: "anfaenger",
    konzepte: ["willenserklaerung", "angebot_annahme", "anfechtung", "vertrauensschaden"],
    sachverhalt:
      "Antiquitätenhändlerin V bietet K per E-Mail eine Biedermeier-Kommode für 1.200 € an. Eigentlich wollte sie 2.100 € verlangen, was auch dem Wert der Kommode entspricht; beim Tippen hat sie zwei Ziffern vertauscht.\nK hält den Preis für günstig, aber nicht für ungewöhnlich. Er antwortet: „Ich nehme das Angebot an“ und mietet für die Abholung einen Transporter für 60 €.\nAm nächsten Morgen bemerkt V den Fehler und schreibt K sofort, sie habe sich vertippt und fühle sich an das Geschäft nicht gebunden. Den Transporter kann K nicht mehr stornieren.",
    fallfrage: "Kann K die Kommode für 1.200 € verlangen? Falls nicht: Muss V ihm die 60 € ersetzen?",
    loesungsskizze: `Frage 1: Anspruch K gegen V aus § 433 I 1 BGB.
I. Entstanden: Kaufvertrag.
1. Angebot der V per E-Mail. Auslegung nach objektivem Empfängerhorizont, §§ 133, 157 BGB: K durfte 1.200 € als gewollten Preis verstehen, der Fehler war nicht erkennbar. Kein versteckter Dissens.
2. Annahme des K (+). Vertrag über 1.200 € (+).
II. Rückwirkend entfallen durch Anfechtung, § 142 I BGB?
1. Anfechtungserklärung gegenüber K, § 143 I, II BGB: Das Wort „Anfechtung“ ist nicht nötig; „vertippt“ und „nicht gebunden“ genügen (+).
2. Anfechtungsgrund: Erklärungsirrtum, § 119 I Alt. 2 BGB. V wollte eine Erklärung dieses Inhalts nicht abgeben, sie hat sich vertippt. Abgrenzung zum Inhaltsirrtum (Alt. 1): Dort weiß der Erklärende, was er sagt, irrt aber über die Bedeutung. Kausalität: Bei Kenntnis und verständiger Würdigung hätte V nicht 900 € unter Wert angeboten (+).
3. Frist, § 121 I BGB: unverzüglich, also ohne schuldhaftes Zögern; sofort nach Entdeckung (+).
Ergebnis Frage 1: Vertrag von Anfang an nichtig, Anspruch (-).
Frage 2: Anspruch K gegen V aus § 122 I BGB.
1. Nach § 119 BGB angefochtene, empfangsbedürftige Willenserklärung (+).
2. Schaden im Vertrauen auf die Gültigkeit (negatives Interesse): K ist so zu stellen, als hätte er von dem Geschäft nie gehört. Dann hätte er den Transporter nicht gemietet: 60 € (+).
3. Obergrenze Erfüllungsinteresse: 2.100 € Wert minus 1.200 € Preis = 900 €, nicht erreicht.
4. Kein Ausschluss, § 122 II BGB: K kannte den Irrtum nicht und musste ihn nicht kennen (+).
Ergebnis Frage 2: 60 € (+).
Schwerpunkt: Anfechtungsgrund und Umfang des Vertrauensschadens.
Ergebnis: keine Lieferung der Kommode, aber Ersatz von 60 €.
Typische Fehler: Anfechtung vor der Auslegung geprüft, Erklärungs- und Inhaltsirrtum verwechselt, § 122 BGB auf das Erfüllungsinteresse (entgangene Kommode) erstreckt, Anfechtungsfrist übergangen.`,
  },
  {
    id: "bgb-stellvertretung-siebtraeger",
    titel: "Die teure Espressomaschine",
    rechtsgebiet: "Zivilrecht – BGB AT",
    schwierigkeit: "fortgeschritten",
    konzepte: ["willenserklaerung", "stellvertretung", "vertreter_ohne_vertretungsmacht"],
    sachverhalt:
      "E möchte eine Siebträgermaschine kaufen, kennt sich damit aber nicht aus. Sie bittet ihre Freundin F, bei Händler H in ihrem Namen eine passende Maschine auszusuchen und zu kaufen. Mehr als 1.000 € soll F nicht ausgeben.\nF entscheidet sich für ein Modell zu 1.400 € und sagt zu H: „Die nehme ich, und zwar für meine Freundin E.“ Die Preisgrenze erwähnt sie nicht.\nAls H von E das Geld verlangt, lehnt E den Kauf ab. So viel habe sie nie ausgeben wollen.",
    fallfrage: "Kann H von E oder von F die Zahlung der 1.400 € verlangen?",
    loesungsskizze: `A. Anspruch H gegen E aus § 433 II BGB.
I. Eigene Willenserklärung der E (-). Zurechnung der Erklärung der F nach § 164 I 1 BGB:
1. Stellvertretung zulässig (+), kein höchstpersönliches Geschäft (ein Satz).
2. Eigene Willenserklärung der F: Sie wählt das Modell selbst aus, also Vertreterin und nicht Botin (+).
3. In fremdem Namen: „für meine Freundin E“, § 164 I 2 BGB (+).
4. Mit Vertretungsmacht: Innenvollmacht, § 167 I Alt. 1 BGB, aber auf 1.000 € beschränkt; 1.400 € liegen außerhalb (-).
5. Rechtsschein: §§ 170 bis 172 BGB sowie Duldungs- und Anscheinsvollmacht (-). E hat gegenüber H keinen Rechtsschein gesetzt; die bloße Behauptung der F genügt nicht.
II. Vertrag daher schwebend unwirksam, § 177 I BGB. E verweigert die Genehmigung gegenüber H: endgültig unwirksam.
Ergebnis A: (-).
B. Anspruch H gegen F aus § 179 I BGB.
1. Vertragsschluss als Vertreterin ohne Vertretungsmacht (+), Genehmigung verweigert (+).
2. Umfang: F kannte die Preisgrenze und damit den Mangel der Vertretungsmacht. § 179 II BGB (nur Vertrauensschaden) greift deshalb nicht; H kann nach seiner Wahl Erfüllung oder Schadensersatz verlangen.
3. Kein Ausschluss nach § 179 III BGB: H kannte den Mangel nicht und musste ihn nicht kennen; ohne konkrete Anhaltspunkte keine Pflicht zur Nachforschung. F ist nicht beschränkt geschäftsfähig (+).
4. Rechtsfolge: Wählt H Erfüllung, muss F 1.400 € zahlen, aber Zug um Zug gegen Übergabe und Übereignung der Maschine, §§ 320, 322 BGB.
Ergebnis B: (+).
Schwerpunkt: Überschreitung der Innenvollmacht und Haftung nach § 179 I BGB.
Ergebnis: kein Anspruch gegen E, aber gegen F auf Zahlung von 1.400 € Zug um Zug gegen die Maschine.
Typische Fehler: Bitte der E (Innenverhältnis) und Vollmacht nicht getrennt, Rechtsscheinsvollmacht ohne Anknüpfungspunkt bejaht, § 179 I und II BGB nicht unterschieden, Genehmigung übersehen.`,
  },
  {
    id: "bgb-unmoeglichkeit-gemaelde",
    titel: "Das verbrannte Gemälde",
    rechtsgebiet: "Zivilrecht – Schuldrecht AT",
    schwierigkeit: "fortgeschritten",
    konzepte: ["unmoeglichkeit", "schadensersatz_statt_leistung", "fahrlaessigkeit"],
    sachverhalt:
      "K kauft bei Galeristin V ein Ölgemälde, ein Einzelstück, für 4.000 €. Er soll es in der nächsten Woche abholen und dann bezahlen.\nAm Abend vor der Abholung lässt V in der Galerie eine Kerze unbeaufsichtigt brennen. Ein Vorhang fängt Feuer, das Gemälde verbrennt vollständig.\nK hatte das Bild bereits für 4.800 € an einen Sammler weiterverkauft und verlangt von V die 800 €, die ihm nun entgehen. V will wenigstens den Kaufpreis haben.",
    fallfrage:
      "1. Kann K noch die Lieferung des Gemäldes verlangen? 2. Muss K den Kaufpreis zahlen? 3. Kann K von V 800 € Schadensersatz verlangen?",
    loesungsskizze: `Frage 1: Anspruch K gegen V aus § 433 I 1 BGB.
1. Entstanden durch wirksamen Kaufvertrag (+).
2. Ausgeschlossen nach § 275 I BGB: Stückschuld, das Gemälde ist zerstört, niemand kann mehr leisten (objektive Unmöglichkeit) (+). Ob V das zu vertreten hat, spielt hier keine Rolle.
Ergebnis: (-).
Frage 2: Anspruch V gegen K aus § 433 II BGB.
1. Entstanden (+).
2. Entfallen nach § 326 I 1 Hs. 1 BGB: gegenseitiger Vertrag, V braucht nach § 275 I BGB nicht zu leisten (+).
3. Keine Ausnahme: K ist nicht verantwortlich und nicht im Annahmeverzug (Abholung erst am nächsten Tag), § 326 II 1 BGB (-). Gefahr nicht übergegangen, § 446 S. 1 BGB (-), keine Übergabe.
Ergebnis: K muss nicht zahlen.
Frage 3: Anspruch K gegen V aus §§ 280 I, III, 283 S. 1 BGB.
1. Schuldverhältnis: Kaufvertrag (+).
2. Nachträglicher Ausschluss der Leistungspflicht nach § 275 I BGB (+). Abgrenzung: § 311a II BGB nur bei anfänglicher Unmöglichkeit.
3. Vertretenmüssen wird vermutet, § 280 I 2 BGB; unbeaufsichtigte Kerze ist zudem fahrlässig, § 276 I 1, II BGB (+).
4. Schaden: K ist so zu stellen, als hätte V ordentlich erfüllt (positives Interesse). Entgangener Gewinn, § 252 BGB: 4.800 € minus 4.000 € = 800 €. Der Kaufpreis wird nicht zusätzlich ersetzt, K spart ihn ja.
Ergebnis: 800 € (+).
Schwerpunkt: Zusammenspiel von §§ 275, 326 und 283 BGB, Berechnung des Schadens.
Ergebnis: keine Lieferung, kein Kaufpreis, aber 800 € Schadensersatz.
Typische Fehler: Verschulden schon bei § 275 BGB geprüft, Schicksal der Gegenleistung vergessen, § 311a II statt § 283 BGB, Kaufpreis als Schaden mitgerechnet.`,
  },
  {
    id: "bgb-cic-supermarkt",
    titel: "Ausgerutscht im Supermarkt",
    rechtsgebiet: "Zivilrecht – Schuldrecht AT",
    schwierigkeit: "fortgeschritten",
    konzepte: ["vorvertragliches_schuldverhaeltnis", "erfuellungsgehilfe", "fahrlaessigkeit", "rechtsgutsverletzung"],
    sachverhalt:
      "K will im Supermarkt des S einkaufen. Vor dem Kühlregal rutscht sie in einer Wasserlache aus und bricht sich das Handgelenk.\nDer Angestellte A hatte die Lache schon eine Stunde vorher gesehen, wollte aber erst die Getränke einräumen. S hat A sorgfältig ausgesucht und regelmäßig kontrolliert, Beanstandungen gab es nie.\nK hatte noch nichts in den Einkaufswagen gelegt. Für die Behandlung musste sie 300 € selbst zahlen. Diesen Betrag und ein angemessenes Schmerzensgeld verlangt sie von S.",
    fallfrage: "Hat K gegen S Anspruch auf Ersatz der Behandlungskosten und auf Schmerzensgeld?",
    loesungsskizze: `A. Anspruch aus §§ 280 I, 311 II, 241 II BGB (culpa in contrahendo).
1. Schuldverhältnis: noch kein Kaufvertrag. Vorvertragliches Schuldverhältnis, § 311 II Nr. 2 BGB: K betritt den Markt als mögliche Kundin und gewährt S damit die Möglichkeit, auf ihre Rechtsgüter einzuwirken (+).
2. Pflichtverletzung: Schutzpflicht aus § 241 II BGB, Verkehrsflächen von Gefahren freizuhalten; Lache seit einer Stunde (+).
3. Vertretenmüssen, vermutet nach § 280 I 2 BGB: Zurechnung des Verschuldens des A nach § 278 S. 1 BGB. A ist mit Wissen und Wollen des S in dessen Pflichtenkreis tätig, also Erfüllungsgehilfe; er hat die Gefahr erkannt und liegen gelassen, fahrlässig, § 276 II BGB (+). Keine Entlastung wegen sorgfältiger Auswahl.
4. Schaden: 300 € Behandlungskosten, § 249 II 1 BGB; Schmerzensgeld, § 253 II BGB (Verletzung des Körpers) (+). Mitverschulden, § 254 I BGB: keine Anhaltspunkte (-).
Ergebnis A: (+).
B. Anspruch aus § 831 I 1 BGB.
1. A ist weisungsgebunden, also Verrichtungsgehilfe; widerrechtliche Körperverletzung in Ausführung der Verrichtung (+).
2. Entlastung nach § 831 I 2 BGB: S hat A sorgfältig ausgewählt und überwacht (+).
Ergebnis B: (-).
C. Anspruch aus § 823 I BGB: eigene Pflichtverletzung des S? Reinigung durfte übertragen werden, Überwachung ist erfolgt (-).
Schwerpunkt: Schuldverhältnis ohne Vertrag und Unterschied zwischen § 278 und § 831 BGB.
Ergebnis: Anspruch aus §§ 280 I, 311 II Nr. 2, 241 II BGB auf 300 € und Schmerzensgeld (+).
Typische Fehler: Vertragliche Haftung verneint, weil noch nichts gekauft wurde; § 278 BGB im Deliktsrecht angewendet; § 831 BGB als Zurechnungsnorm behandelt; § 253 II BGB nicht genannt.`,
  },
  {
    id: "bgb-widerruf-kopfhoerer",
    titel: "Die ausprobierten Kopfhörer",
    rechtsgebiet: "Zivilrecht – Verbraucherrecht",
    schwierigkeit: "fortgeschritten",
    konzepte: ["verbraucherwiderruf"],
    sachverhalt:
      "K bestellt für sich privat im Onlineshop der V-GmbH kabellose Kopfhörer für 180 €. In der Bestellbestätigung wird sie ordnungsgemäß über ihr Widerrufsrecht belehrt.\nAm 3. Mai kommt das Paket an, die Kopfhörer liegen unversiegelt im Karton. K hört zwei Lieder zur Probe und findet den Klang zu dumpf.\nAm 16. Mai schreibt sie der V-GmbH per E-Mail, sie widerrufe den Kauf, und gibt das Paket noch am selben Tag auf. Die V-GmbH will nur 140 € erstatten, weil die Kopfhörer ausgepackt und benutzt worden seien.",
    fallfrage: "Kann K von der V-GmbH die vollen 180 € zurückverlangen?",
    loesungsskizze: `Anspruch K gegen V-GmbH aus §§ 355 III 1, 357 I BGB.
I. Widerrufsrecht, § 312g I BGB.
1. Verbrauchervertrag, §§ 310 III, 312 I BGB: K Verbraucherin (§ 13 BGB), V-GmbH Unternehmerin (§ 14 I BGB), Zahlung eines Preises (+).
2. Fernabsatzvertrag, § 312c I BGB: Vertragsschluss ausschließlich über Fernkommunikationsmittel in einem organisierten Vertriebssystem (Onlineshop) (+).
3. Kein Ausschluss nach § 312g II BGB, insbesondere nicht nach Nr. 3 (keine versiegelte Ware) (+).
II. Widerrufserklärung, § 355 I 2 bis 4 BGB: eindeutig, per E-Mail möglich, ohne Begründung (+).
III. Frist: 14 Tage, § 355 II 1 BGB. Beginn beim Verbrauchsgüterkauf erst mit Erhalt der Ware, § 356 II Nr. 1 Buchst. a BGB, und nicht vor ordnungsgemäßer Belehrung, § 356 III 1 BGB. Der 3. Mai zählt nicht mit (§ 187 I BGB), Fristende mit Ablauf des 17. Mai (§ 188 I BGB). Widerruf am 16. Mai rechtzeitig; schon die Absendung genügt, § 355 I 5 BGB (+).
IV. Rechtsfolge: Rückgewähr der 180 €, §§ 355 III 1, 357 I BGB. Zurückbehaltungsrecht nach § 357 IV 1 BGB nur, bis die Ware da oder die Absendung nachgewiesen ist.
V. Kürzung um 40 € als Wertersatz, § 357a I BGB? Nur bei einem Umgang, der zur Prüfung von Beschaffenheit, Eigenschaften und Funktionsweise nicht notwendig war. Auspacken und kurzes Probehören entspricht dem Test im Ladengeschäft (-). Weitere Ansprüche gegen K sind ausgeschlossen, § 361 I BGB.
Schwerpunkt: Fristberechnung und Wertersatz.
Ergebnis: 180 € (+).
Typische Fehler: Frist ab Vertragsschluss gerechnet, Tag der Lieferung mitgezählt, Widerruf mit Rücktritt oder Mängelrechten vermischt, Wertersatz ohne § 357a I Nr. 1 BGB bejaht.`,
  },
  {
    id: "bgb-kaufmangel-laptop",
    titel: "Das flackernde Display",
    rechtsgebiet: "Zivilrecht – Kaufrecht",
    schwierigkeit: "examen",
    konzepte: ["sachmangel", "ruecktritt_vertrag"],
    sachverhalt:
      "Studentin K kauft im Geschäft des Elektronikhändlers V für private Zwecke einen neuen Laptop für 900 €. Nach vier Monaten fällt immer wieder das Display aus. Ob ein Produktionsfehler oder falsche Bedienung dahintersteckt, lässt sich nicht aufklären.\nK bringt das Gerät zu V, schildert das Problem und bittet um Reparatur. Sechs Wochen lang geschieht trotz zweier Nachfragen nichts. Daraufhin schreibt K, sie trete vom Kauf zurück und wolle ihr Geld wiederhaben.\nV entgegnet, K müsse erst beweisen, dass der Laptop schon bei der Übergabe defekt war. Außerdem habe sie ihm keine Frist gesetzt.",
    fallfrage: "Kann K von V Rückzahlung der 900 € verlangen?",
    loesungsskizze: `Anspruch K gegen V aus §§ 437 Nr. 2, 323 I, 346 I BGB.
I. Kaufvertrag (+). Verbrauchsgüterkauf, § 474 I 1 BGB: K Verbraucherin (§ 13 BGB), V Unternehmer (§ 14 I BGB), Laptop = Ware (+).
II. Rücktrittserklärung, § 349 BGB (+).
III. Rücktrittsgrund.
1. Sachmangel, § 434 BGB: Objektive Anforderungen verfehlt, § 434 III 1 Nr. 1 und 2 BGB; ein Laptop mit ausfallendem Display eignet sich nicht für die gewöhnliche Verwendung (+).
2. Bei Gefahrübergang, also bei Übergabe, § 446 S. 1 BGB: Ursache unklar. Grundsätzlich müsste K das beweisen (§ 363 BGB). Aber Vermutung des § 477 I 1 BGB: Der Mangel zeigt sich innerhalb eines Jahres (vier Monate). Es genügt, dass die Mangelerscheinung in dieser Zeit auftritt; V müsste beweisen, dass sie erst später verursacht wurde, etwa durch falsche Bedienung. Das gelingt ihm nicht (+).
3. Fristsetzung, § 323 I BGB: ausdrücklich nicht erfolgt. Entbehrlich nach § 475d I Nr. 1 BGB: Es genügt, dass K den Mangel mitteilt und eine angemessene Frist verstreicht. K hat V unterrichtet und das Gerät übergeben (§ 439 V BGB); nach sechs Wochen und zwei Nachfragen ist eine angemessene Frist abgelaufen (+). § 475d I BGB verdrängt § 323 II und § 440 BGB.
4. Kein Ausschluss: Mangel nicht unerheblich, § 323 V 2 BGB; Rücktritt nicht wegen Verjährung unwirksam, §§ 218 I, 438 I Nr. 3 BGB (zwei Jahre) (+).
IV. Rechtsfolge: Rückgewähr des Kaufpreises, § 346 I BGB, Zug um Zug gegen Rückübereignung des Laptops, § 348 BGB; das Gerät ist schon bei V. Nutzungsersatz (§ 346 I, II 1 Nr. 1 BGB) hat V nicht verlangt.
Schwerpunkt: Vermutung des § 477 BGB und entbehrliche Fristsetzung nach § 475d BGB.
Ergebnis: 900 € (+).
Typische Fehler: alte Frist von sechs Monaten bei § 477 BGB, Fristsetzung nur an § 323 II oder § 440 BGB gemessen, Mangel bei Gefahrübergang nicht geprüft, Zug-um-Zug-Leistung vergessen.`,
  },
  {
    id: "bgb-deliktsrecht-fussball",
    titel: "Der Fußball und die Scheibe",
    rechtsgebiet: "Zivilrecht – Deliktsrecht",
    schwierigkeit: "anfaenger",
    konzepte: ["rechtsgutsverletzung", "haftungsbegruendende_kausalitaet", "fahrlaessigkeit"],
    sachverhalt:
      "Der 25-jährige S kickt auf einer Wiese direkt neben dem Wohnhaus der E einen Fußball mit voller Wucht in Richtung eines improvisierten Tores.\nEr verfehlt das Tor deutlich, der Ball zertrümmert die Fensterscheibe der E. Die Reparatur kostet 450 €.",
    fallfrage: "Hat E gegen S einen Anspruch auf Zahlung von 450 € aus § 823 I BGB?",
    loesungsskizze: `Anspruch E gegen S aus § 823 I BGB.
1. Rechtsgutsverletzung: Eigentum der E, Substanzverletzung der Scheibe (+).
2. Verletzungshandlung: Schuss = menschliches, vom Willen gesteuertes Verhalten (+).
3. Haftungsbegründende Kausalität: Äquivalenz (Schuss nicht hinwegdenkbar) und Adäquanz (nicht außerhalb aller Wahrscheinlichkeit) (+); Schutzzweck der Norm (+).
4. Rechtswidrigkeit: durch die Rechtsgutsverletzung indiziert, Rechtfertigungsgründe nicht ersichtlich (+).
5. Verschulden: Fahrlässigkeit = Außerachtlassen der im Verkehr erforderlichen Sorgfalt, § 276 II BGB. Scharfer Schuss direkt neben einem Wohnhaus: Schaden vorhersehbar und vermeidbar, etwa durch Abstand oder andere Schussrichtung (+). Der 25-jährige S ist verschuldensfähig, §§ 827, 828 BGB nicht einschlägig (höchstens ein Halbsatz).
6. Schaden: Geldbetrag statt Herstellung, § 249 II 1 BGB: 450 €; Umsatzsteuer nur, soweit sie angefallen ist, § 249 II 2 BGB. Haftungsausfüllende Kausalität (+).
Schwerpunkt: Fahrlässigkeit.
Ergebnis: Anspruch (+).
Typische Fehler: Prüfungsreihenfolge, Fahrlässigkeit nur behauptet statt am Sachverhalt begründet, haftungsbegründende und haftungsausfüllende Kausalität vermischt, § 249 II 1 BGB nicht genannt.`,
  },
  {
    id: "bgb-tierhalter-hund",
    titel: "Der Hund und die Joggerin",
    rechtsgebiet: "Zivilrecht – Deliktsrecht",
    schwierigkeit: "anfaenger",
    konzepte: ["rechtsgutsverletzung", "gefaehrdungshaftung"],
    sachverhalt:
      "H hält aus Freude an Hunden den Labrador Bruno. Beim Spaziergang führt sie ihn im Park an einer stabilen Leine.\nAls ein Eichhörnchen über den Weg läuft, reißt sich Bruno mit einem plötzlichen Satz los und springt die Joggerin J an. J stürzt und verstaucht sich den Knöchel. Ihre Sportuhr im Wert von 200 € wird dabei zerstört.\nH meint, sie habe alles richtig gemacht und müsse deshalb nicht zahlen.",
    fallfrage: "Kann J von H Ersatz für die Uhr und ein Schmerzensgeld verlangen?",
    loesungsskizze: `A. Anspruch J gegen H aus § 833 S. 1 BGB (Gefährdungshaftung).
1. Rechtsgutsverletzung: Körper und Gesundheit (Knöchel), Sache (Uhr) (+).
2. Durch ein Tier: Es muss sich die spezifische Tiergefahr verwirklichen, also das unberechenbare, selbsttätige Verhalten des Tieres. Losreißen und Anspringen (+). Kausalität (+).
3. H ist Tierhalterin: Sie hat die Bestimmungsmacht über Bruno und hält ihn im eigenen Interesse (+).
4. Kein Entlastungsbeweis nach § 833 S. 2 BGB: Er gilt nur für Haustiere, die Beruf, Erwerbstätigkeit oder Unterhalt dienen. Bruno wird aus Freude gehalten (Luxustier). Dass H sorgfältig war, hilft ihr deshalb nicht.
5. Schaden: Uhr zerstört, Herstellung nicht möglich, Wertersatz 200 €, § 251 I BGB; Schmerzensgeld, § 253 II BGB (+). Mitverschulden, § 254 I BGB: keine Anhaltspunkte (-).
Ergebnis A: (+).
B. Anspruch aus § 823 I BGB: Verschulden der H? Stabile Leine, plötzlicher Satz, kein Sorgfaltsverstoß erkennbar (-).
Schwerpunkt: Tiergefahr und Unterschied zwischen Luxus- und Nutztier.
Ergebnis: Anspruch aus § 833 S. 1 BGB (+).
Typische Fehler: Verschulden der Halterin geprüft, obwohl § 833 S. 1 BGB keines verlangt; § 833 S. 2 BGB auf ein Luxustier angewendet; Tiergefahr nicht definiert.`,
  },
  {
    id: "bgb-bereicherung-doppelzahlung",
    titel: "Doppelt überwiesen",
    rechtsgebiet: "Zivilrecht – Bereicherungsrecht",
    schwierigkeit: "fortgeschritten",
    konzepte: ["leistungskondiktion", "entreicherung"],
    sachverhalt:
      "M schuldet dem Maler H 800 € und überweist den Betrag. Zwei Wochen später überweist er die 800 € noch einmal, weil er die erste Zahlung vergessen hat.\nH merkt nicht, dass er das Geld doppelt bekommen hat, freut sich aber über den guten Kontostand. Er gönnt sich deshalb für 500 € eine Wochenendreise, die er sonst nicht gemacht hätte. Mit den übrigen 300 € bezahlt er seine fällige Stromrechnung.\nEinen Monat später fällt M der Fehler auf.",
    fallfrage: "Kann M von H die zweiten 800 € zurückverlangen?",
    loesungsskizze: `Anspruch M gegen H aus § 812 I 1 Alt. 1 BGB (Leistungskondiktion).
I. Voraussetzungen.
1. Etwas erlangt: Gutschrift über 800 € auf dem Konto (+).
2. Durch Leistung des M: bewusste und zweckgerichtete Mehrung fremden Vermögens; M wollte seine Schuld erfüllen (+).
3. Ohne rechtlichen Grund: Die Forderung war schon durch die erste Zahlung erloschen, § 362 I BGB (+).
4. Kein Ausschluss nach § 814 Alt. 1 BGB: verlangt positive Kenntnis der Nichtschuld im Zeitpunkt der Leistung. M hatte die Zahlung vergessen, das genügt nicht (-).
II. Umfang: Herausgabe der Gutschrift nicht möglich, Wertersatz 800 €, § 818 II BGB.
III. Entreicherung, § 818 III BGB.
1. Wochenendreise 500 €: Luxusausgabe, die H sonst nicht gemacht hätte; er hat keine eigenen Aufwendungen erspart. Entreichert (+).
2. Stromrechnung 300 €: H hätte sie ohnehin bezahlen müssen; er hat eigenes Geld gespart und ist noch bereichert (-).
3. Keine verschärfte Haftung, §§ 818 IV, 819 I BGB: verlangt positive Kenntnis vom fehlenden Rechtsgrund. H hat die Doppelzahlung nicht bemerkt; fahrlässige Unkenntnis reicht nicht (-).
Schwerpunkt: Entreicherung mit Unterscheidung von Luxusausgabe und ersparter Aufwendung.
Ergebnis: 300 € (+), 500 € (-).
Typische Fehler: § 814 BGB bei bloßem Vergessen bejaht, Entreicherung pauschal für alles Ausgegebene angenommen, § 819 I BGB schon bei Fahrlässigkeit, Leistungsbegriff nicht definiert.`,
  },
  {
    id: "bgb-goa-wasserschaden",
    titel: "Wasser unter der Haustür",
    rechtsgebiet: "Zivilrecht – Gesetzliche Schuldverhältnisse",
    schwierigkeit: "fortgeschritten",
    konzepte: ["goa"],
    sachverhalt:
      "N ist für drei Wochen verreist und nicht zu erreichen. Sein Nachbar G bemerkt, dass unter der Haustür des N Wasser hervorläuft.\nEr lässt die Tür von einem Schlüsseldienst öffnen, dreht den Haupthahn zu und beauftragt eine Firma, die das Wasser noch am selben Tag absaugt. Der Schlüsseldienst kostet 150 €, das Absaugen 400 €; G bezahlt beide Rechnungen. Ohne sein Eingreifen wäre der Holzboden im ganzen Erdgeschoss zerstört worden.\nAls N zurückkommt, will er nichts erstatten. Er habe G um nichts gebeten.",
    fallfrage: "Kann G von N Ersatz der 550 € verlangen?",
    loesungsskizze: `Anspruch G gegen N aus §§ 677, 683 S. 1, 670 BGB (berechtigte Geschäftsführung ohne Auftrag).
1. Geschäftsbesorgung: jede Tätigkeit rechtlicher oder tatsächlicher Art; Öffnen, Abdrehen, Absaugen (+).
2. Fremdes Geschäft: Die Sicherung des Hauses gehört zum Pflichten- und Interessenkreis des N, objektiv fremd (+).
3. Fremdgeschäftsführungswille: bei objektiv fremdem Geschäft vermutet (+).
4. Ohne Auftrag oder sonstige Berechtigung (+).
5. Berechtigt, § 683 S. 1 BGB:
 a) Interesse: objektiv nützlich, weil ein größerer Schaden verhindert wird (+).
 b) Wille: Ein wirklicher Wille des N ist nicht bekannt. Der mutmaßliche Wille folgt mangels anderer Anhaltspunkte aus dem Interesse: Ein vernünftiger Hauseigentümer hätte zugestimmt (+). Maßgeblich ist der Zeitpunkt der Übernahme; dass N hinterher nicht zahlen will, ändert nichts.
6. Rechtsfolge: Ersatz der Aufwendungen wie ein Beauftragter, § 670 BGB. Aufwendungen = freiwillige Vermögensopfer, die G nach den Umständen für erforderlich halten durfte. Schlüsseldienst 150 € und Absaugen 400 € (+). Anzeigepflicht aus § 681 S. 1 BGB steht nicht entgegen, N war nicht erreichbar.
Schwerpunkt: Interesse und mutmaßlicher Wille.
Ergebnis: 550 € (+).
Typische Fehler: Spätere Ablehnung des N als entgegenstehenden Willen gewertet, § 670 BGB ohne § 683 BGB zitiert, Interesse und Wille nicht getrennt, daneben § 812 BGB geprüft, obwohl die berechtigte GoA einen Rechtsgrund gibt.`,
  },
  {
    id: "bgb-gutglaeubiger-erwerb-kamera",
    titel: "Die geliehene Kamera",
    rechtsgebiet: "Zivilrecht – Sachenrecht",
    schwierigkeit: "fortgeschritten",
    konzepte: ["herausgabeanspruch", "gutglaeubiger_erwerb"],
    sachverhalt:
      "E leiht seinem Bekannten L für zwei Wochen seine Systemkamera.\nL braucht Geld und verkauft sie über eine Kleinanzeige an D. Mit 700 € zahlt D den üblichen Gebrauchtpreis. L gibt sich als Eigentümer aus, und D hat keinen Anlass, daran zu zweifeln. D nimmt die Kamera mit.\nAls E davon erfährt, verlangt er sie von D heraus.",
    fallfrage: "Kann E von D die Kamera nach § 985 BGB herausverlangen? Wie wäre es, wenn L sie dem E gestohlen hätte?",
    loesungsskizze: `Ausgangsfall: Anspruch E gegen D aus § 985 BGB.
1. D ist Besitzer, § 854 I BGB (+).
2. E ist Eigentümer?
 a) Ursprünglich (+). Die Leihe (§ 598 BGB) ändert daran nichts, der Kaufvertrag zwischen L und D ebenfalls nicht (Trennungsprinzip).
 b) Verlust durch Übereignung L an D, §§ 929 S. 1, 932 I 1 BGB:
 aa) Einigung über den Eigentumsübergang (+), Übergabe (+), Einigsein (+).
 bb) L nicht berechtigt: weder Eigentümer noch nach § 185 I BGB ermächtigt.
 cc) Überwindung durch guten Glauben: Rechtsgeschäft im Sinne eines Verkehrsgeschäfts (+). Rechtsschein: L verschafft D den Besitz (+). Guter Glaube, § 932 II BGB: weder Kenntnis noch grob fahrlässige Unkenntnis; üblicher Preis, keine Verdachtsmomente. Er wird vermutet (Wortlaut „es sei denn“) (+).
 dd) Kein Abhandenkommen, § 935 I 1 BGB = unfreiwilliger Verlust des unmittelbaren Besitzes. E hat die Kamera freiwillig aus der Hand gegeben (+).
 D ist Eigentümer geworden.
Ergebnis: § 985 BGB (-).
Abwandlung: Die Kamera ist gestohlen, also abhandengekommen, § 935 I 1 BGB. Kein gutgläubiger Erwerb, obwohl D gutgläubig ist; keine Ausnahme nach § 935 II BGB. E bleibt Eigentümer. D hat kein Recht zum Besitz, § 986 I 1 BGB: Der Kaufvertrag wirkt nur zwischen L und D.
Ergebnis: § 985 BGB (+).
Schwerpunkt: guter Glaube und Abhandenkommen.
Ergebnis: im Ausgangsfall kein Herausgabeanspruch, bei Diebstahl schon.
Typische Fehler: Kaufvertrag und Übereignung vermischt, § 935 BGB beim Verleihen bejaht, vom Erwerber den Beweis des guten Glaubens verlangt, in der Abwandlung das Recht zum Besitz nicht angesprochen.`,
  },
  {
    id: "bgb-ebv-ebike",
    titel: "Das gestohlene E-Bike",
    rechtsgebiet: "Zivilrecht – Sachenrecht",
    schwierigkeit: "examen",
    konzepte: ["herausgabeanspruch", "gutglaeubiger_erwerb", "verwendungsersatz"],
    sachverhalt:
      "E wird ihr E-Bike aus dem Fahrradkeller gestohlen. Der Dieb verkauft es für 1.500 € an D. Weil er einen gut gefälschten Kaufbeleg vorlegt, schöpft D keinen Verdacht.\nNach zwei Monaten fällt der Motor wegen eines Materialfehlers aus. D lässt für 400 € einen neuen einbauen, ohne den das Rad nicht zu gebrauchen wäre. Außerdem lässt er den Rahmen für 120 € neongelb lackieren; den Marktwert erhöht das nicht.\nKurz darauf entdeckt E ihr Rad und verlangt es zurück. D will es nur gegen Zahlung von 520 € herausgeben.",
    fallfrage: "Kann E von D die Herausgabe des E-Bikes verlangen, und muss sie ihm dafür etwas zahlen?",
    loesungsskizze: `A. Anspruch E gegen D aus § 985 BGB.
1. E Eigentümerin: ursprünglich (+). Kein Verlust an D: §§ 929 S. 1, 932 BGB scheitern an § 935 I 1 BGB, das Rad ist gestohlen. Die Gutgläubigkeit des D ändert daran nichts.
2. D Besitzer, § 854 I BGB (+).
3. Kein Recht zum Besitz, § 986 I 1 BGB: Der Kaufvertrag mit dem Dieb wirkt nicht gegenüber E. Das Zurückbehaltungsrecht aus § 1000 S. 1 BGB ist nach h.L. kein Recht zum Besitz, sondern eine Einrede (a.A. teilweise die Rechtsprechung). Der Streit wirkt sich nicht aus: In beiden Fällen wird Zug um Zug verurteilt.
Herausgabeanspruch (+).
B. Gegenrecht des D aus §§ 994 I 1, 1000 S. 1 BGB.
1. Eigentümer-Besitzer-Verhältnis im Zeitpunkt der Verwendungen (+). D war gutgläubig und nicht verklagt, § 994 II BGB greift nicht.
2. Verwendungen = Vermögensaufwendungen, die der Sache zugutekommen sollen.
 a) Neuer Motor, 400 €: notwendig, weil objektiv erforderlich, um die Sache in ihrem Bestand und ihrer Nutzbarkeit zu erhalten (+). Keine gewöhnlichen Erhaltungskosten nach § 994 I 2 BGB: Ausfall durch Materialfehler, keine regelmäßig wiederkehrende Ausgabe. Ersatz (+).
 b) Lackierung, 120 €: nicht notwendig. Ersatz nur bei noch vorhandener Werterhöhung, § 996 BGB; der Marktwert ist nicht gestiegen, Luxusverwendung (-). Wegnahme nach § 997 I BGB praktisch nicht möglich.
3. D kann die Herausgabe verweigern, bis er 400 € erhält; § 1000 S. 2 BGB (Erlangung durch vorsätzliche unerlaubte Handlung) greift nicht. Entsprechend § 274 I BGB Verurteilung Zug um Zug.
C. Nutzungen der zwei Monate muss D nicht ersetzen, § 993 I Hs. 2 BGB (nur ansprechen, wenn Zeit bleibt).
Schwerpunkt: Einordnung der Verwendungen und Wirkung des § 1000 BGB.
Ergebnis: Herausgabe (+), Zug um Zug gegen Zahlung von 400 €.
Typische Fehler: § 935 BGB wegen der Gutgläubigkeit übergangen, notwendige und nützliche Verwendungen nicht getrennt, § 1000 BGB ungeprüft als Recht zum Besitz behandelt, §§ 812 ff. BGB neben den §§ 994 ff. BGB angewendet.`,
  },
];
