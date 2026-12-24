import { BETREIBER as B } from "./betreiber";
import { euro, PLAENE, PUNKT_DECKEL_CENT, PUNKTE_PAKETE, PUNKTE_PREIS } from "./plaene";
import { SEITE_URL } from "./seite";

/** Rechtstexte als Daten: Die Seiten zeigen sie an, die Vertragsbestätigung per E-Mail enthält sie im Wortlaut. */
export type Abschnitt = { titel: string; text: (string | string[])[] };

const adresse = `${B.name}, ${B.firma}, ${B.anschrift.join(", ")}`;
const telefon = B.telefon ? `, Telefon: ${B.telefon}` : "";

/** Muster-Widerrufsbelehrung nach Anlage 1 zu Art. 246a § 1 Abs. 2 Satz 2 EGBGB, ausgefüllt für Dienstleistungen. */
export const WIDERRUFSBELEHRUNG: Abschnitt[] = [
  { titel: "Widerrufsrecht", text: [
    "Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu widerrufen.",
    "Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag des Vertragsabschlusses.",
    `Um Ihr Widerrufsrecht auszuüben, müssen Sie uns (${adresse}, E-Mail: ${B.email}${telefon}) mittels einer eindeutigen Erklärung (z. B. ein mit der Post versandter Brief oder eine E-Mail) über Ihren Entschluss, diesen Vertrag zu widerrufen, informieren. Sie können dafür das beigefügte Muster-Widerrufsformular verwenden, das jedoch nicht vorgeschrieben ist.`,
    `Sie können Ihr Widerrufsrecht auch online unter ${SEITE_URL}/widerruf ausüben. Der Link „Vertrag widerrufen“ steht am Ende jeder Seite. Wenn Sie diese Online-Funktion nutzen, übermitteln wir Ihnen unverzüglich per E-Mail eine Eingangsbestätigung mit dem Inhalt der Widerrufserklärung sowie Datum und Uhrzeit ihres Eingangs.`,
    "Zur Wahrung der Widerrufsfrist reicht es aus, dass Sie die Mitteilung über die Ausübung des Widerrufsrechts vor Ablauf der Widerrufsfrist absenden.",
  ] },
  { titel: "Folgen des Widerrufs", text: [
    "Wenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle Zahlungen, die wir von Ihnen erhalten haben, unverzüglich und spätestens binnen vierzehn Tagen ab dem Tag zurückzuzahlen, an dem die Mitteilung über Ihren Widerruf dieses Vertrags bei uns eingegangen ist. Für diese Rückzahlung verwenden wir dasselbe Zahlungsmittel, das Sie bei der ursprünglichen Transaktion eingesetzt haben, es sei denn, mit Ihnen wurde ausdrücklich etwas anderes vereinbart; in keinem Fall werden Ihnen wegen dieser Rückzahlung Entgelte berechnet.",
    "Haben Sie verlangt, dass die Dienstleistungen während der Widerrufsfrist beginnen sollen, so haben Sie uns einen angemessenen Betrag zu zahlen, der dem Anteil der bis zu dem Zeitpunkt, zu dem Sie uns von der Ausübung des Widerrufsrechts hinsichtlich dieses Vertrags unterrichten, bereits erbrachten Dienstleistungen im Vergleich zum Gesamtumfang der im Vertrag vorgesehenen Dienstleistungen entspricht.",
  ] },
  { titel: "Vorzeitiges Erlöschen", text: [
    "Das Widerrufsrecht erlischt bei einem Vertrag über kostenpflichtige Dienstleistungen, wenn wir die Dienstleistung vollständig erbracht haben, Sie vor Beginn ausdrücklich zugestimmt haben, dass wir vor Ablauf der Widerrufsfrist beginnen, und Sie Ihre Kenntnis davon bestätigt haben, dass Ihr Widerrufsrecht mit vollständiger Vertragserfüllung erlischt.",
  ] },
];

/** Muster-Widerrufsformular nach Anlage 2 zu Art. 246a § 1 Abs. 2 Satz 1 Nr. 1 EGBGB. */
export const WIDERRUFSFORMULAR = [
  "(Wenn Sie den Vertrag widerrufen wollen, dann füllen Sie bitte dieses Formular aus und senden Sie es zurück.)",
  `An ${adresse}, E-Mail: ${B.email}`,
  "Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über den Kauf der folgenden Waren (*)/die Erbringung der folgenden Dienstleistung (*)",
  "Bestellt am (*)/erhalten am (*)",
  "Name des/der Verbraucher(s)",
  "Anschrift des/der Verbraucher(s)",
  "Unterschrift des/der Verbraucher(s) (nur bei Mitteilung auf Papier)",
  "Datum",
  "(*) Unzutreffendes streichen.",
];

const p = PLAENE;
export function agb(mitPunkten: boolean): Abschnitt[] {
  const pakete = Object.values(PUNKTE_PAKETE);
  const teile: Abschnitt[] = [
    { titel: "Geltungsbereich", text: [`Diese AGB gelten für die Nutzung des Gutachten-Trainers, angeboten von ${B.name}, ${B.anschrift.join(", ")} („Anbieter“). Für Campus-Lizenzen von Hochschulen gilt vorrangig der jeweilige Lizenzvertrag.`] },
    { titel: "Leistungen", text: [
      "Der Gutachten-Trainer ist eine Online-Lernplattform zum Üben des juristischen Gutachtenstils mit KI-gestütztem Feedback. Auswertungen, Punkteeinschätzungen und Musterlösungen sind Lernhilfen. KI-Systeme können Fehler machen. Die Inhalte sind keine Rechtsberatung und keine verbindliche Bewertung. Sie dürfen nicht zur Bewertung von Prüfungs- oder Studienleistungen eingesetzt werden. Ein bestimmter Lern- oder Prüfungserfolg wird nicht geschuldet.",
      "Für die Nutzung brauchst du einen aktuellen Browser und eine Internetverbindung.",
    ] },
    { titel: "Konto", text: ["Für KI-Funktionen, Abonnements und Einmalkäufe ist ein Konto nötig. Zugangsdaten und Zugangsschlüssel sind geheim zu halten und nicht weiterzugeben."] },
    { titel: "Vertragsschluss", text: [
      "Du wählst auf der Website ein Angebot und wirst zur Bezahlseite unseres Zahlungsdienstleisters Stripe weitergeleitet. Dort kannst du deine Eingaben prüfen und ändern. Mit dem Klick auf die Schaltfläche zum Bezahlen gibst du eine verbindliche Bestellung ab. Der Vertrag kommt zustande, wenn die Zahlung bestätigt oder die Leistung freigeschaltet wird, je nachdem, was zuerst geschieht.",
      "Vertragssprache ist Deutsch. Du erhältst nach dem Kauf eine Bestätigung per E-Mail mit dem Vertragsinhalt, diesen AGB und der Widerrufsbelehrung.",
    ] },
    { titel: "Abonnements, Preise und Kontingente", text: [[
      `Plus kostet ${euro(p.plus.preisMonat!)} pro Monat oder ${euro(p.plus.preisJahr!)} pro Jahr, Examen ${euro(p.examen.preisMonat!)} pro Monat oder ${euro(p.examen.preisJahr!)} pro Jahr. Alle Preise sind Endpreise${B.kleinunternehmer === null ? "" : B.kleinunternehmer ? " (keine Umsatzsteuer gemäß § 19 UStG)" : " inklusive gesetzlicher Umsatzsteuer"}. Die Zahlung erfolgt im Voraus über Stripe.`,
      "Monatsabos laufen auf unbestimmte Zeit und sind jederzeit zum Ende des laufenden Abrechnungsmonats kündbar.",
      "Jahresabos haben eine erste Laufzeit von zwölf Monaten und sind jederzeit zu deren Ende kündbar. Ohne Kündigung verlängern sie sich auf unbestimmte Zeit. Ab dann kannst du jederzeit mit einer Frist von einem Monat kündigen. Für die Zeit nach dem Vertragsende im Voraus gezahlte Beträge erstatten wir anteilig.",
      `Kündigen kannst du über den Link „Verträge hier kündigen“ (${SEITE_URL}/kuendigen), per E-Mail oder zum Ende des bezahlten Zeitraums auch über „Abo verwalten“ in den Einstellungen. Das Recht zur außerordentlichen Kündigung aus wichtigem Grund bleibt unberührt.`,
      "Der monatliche Umfang (z. B. Anzahl der Korrekturen) ergibt sich aus der Preisseite. Er beginnt jeden Monat an dem Kalendertag neu, an dem das Abo begonnen hat, ohne Abo am Tag der Registrierung (fehlt der Tag in einem Monat, am letzten Tag). Nicht genutzte Kontingente verfallen dann.",
      `Zusätzlich gilt je Konto eine monatliche Obergrenze für die Rechenkosten der KI-Funktionen: ${euro(p.free.deckelCent / 100)} in Free, ${euro(p.plus.deckelCent / 100)} in Plus und ${euro(p.examen.deckelCent / 100)} in Examen. Ist sie erreicht, stehen die KI-Funktionen erst mit Beginn des nächsten Monatszeitraums wieder zur Verfügung. Alle übrigen Funktionen und gespeicherten Texte bleiben nutzbar. Der aktuelle Stand ist in den Einstellungen einsehbar.`,
    ]] },
    ...(mitPunkten ? [{ titel: "Punkte", text: [[
      `Wer Plus, Examen oder eine Campus-Lizenz nutzt, kann Punkte als Einmalkauf erwerben: ${pakete.map((x) => `${x.punkte} Punkte für ${euro(x.betrag / 100)}`).join(" oder ")}. Ein Einmalkauf ist kein Abo und verlängert sich nicht.`,
      `Ein geführtes Training kostet ${PUNKTE_PREIS.training} Punkt, eine Korrektur ${PUNKTE_PREIS.auswertung} Punkte, eine Korrektur zu einem eigenen Sachverhalt ${PUNKTE_PREIS.auswertung! + PUNKTE_PREIS.eigen!} Punkte und eine Rep-Fallbesprechung ${PUNKTE_PREIS.rep} Punkte. Für bereits gekaufte Punkte ändern wir diese Werte nicht zu deinem Nachteil.`,
      "Punkte werden erst eingesetzt, wenn dein Kontingent oder die Obergrenze erreicht ist. Vor dem Start siehst du, wie viele Punkte der Vorgang kostet. Schlägt ein Vorgang fehl, schreiben wir die Punkte wieder gut.",
      `Jeder eingesetzte Punkt deckt Rechenkosten bis ${euro(PUNKT_DECKEL_CENT / 100)}. Das reicht bei Texten üblicher Länge für den gewählten Vorgang.`,
      "Punkte haben kein Ablaufdatum und bleiben auch nach dem Ende deines Abos nutzbar. Mit Punkten bezahlte Korrekturen erhältst du dann im vollen Umfang. Die gesetzliche Verjährung bleibt unberührt. Punkte sind an dein Konto gebunden, nicht übertragbar und außer in den gesetzlich oder hier genannten Fällen nicht gegen Geld einlösbar.",
      "Stellen wir den Gutachten-Trainer ein oder kündigen wir dir, ohne dass du dafür einen wichtigen Grund gesetzt hast, erstatten wir nicht eingesetzte Punkte zum Kaufpreis.",
    ]] }] : []),
    { titel: "Widerrufsrecht", text: [
      `Als Verbraucherin oder Verbraucher hast du ein gesetzliches Widerrufsrecht von 14 Tagen. Die Widerrufsbelehrung, das Muster-Formular und die Online-Funktion findest du unter ${SEITE_URL}/widerruf.`,
      ...(mitPunkten ? ["Hast du verlangt, dass wir vor Ablauf der Widerrufsfrist beginnen, und widerrufst einen Punktekauf, erstatten wir den Kaufpreis abzüglich des Anteils der bereits eingesetzten Punkte."] : []),
    ] },
    { titel: "Mängelrechte", text: ["Für den Gutachten-Trainer gelten die gesetzlichen Mängelrechte für digitale Produkte (§§ 327 ff. BGB). Wir stellen während der Vertragslaufzeit die Aktualisierungen bereit, die für den Erhalt der Vertragsmäßigkeit nötig sind."] },
    { titel: "Pflichten der Nutzer:innen", text: ["Untersagt sind insbesondere: die Nutzung für Prüfungs- oder Hausarbeitsleistungen entgegen der jeweiligen Prüfungsordnung, das Hochladen fremder urheberrechtlich geschützter Klausuren ohne Berechtigung, Versuche, Schutzmechanismen zu umgehen, sowie automatisierte Massenabfragen."] },
    { titel: "Haftung", text: [
      "Der Anbieter haftet unbeschränkt bei Vorsatz und grober Fahrlässigkeit, bei Verletzung von Leben, Körper oder Gesundheit, nach dem Produkthaftungsgesetz sowie im Umfang einer übernommenen Garantie. Bei leichter Fahrlässigkeit haftet er nur bei Verletzung wesentlicher Vertragspflichten, begrenzt auf den vertragstypischen, vorhersehbaren Schaden. Wesentlich sind Pflichten, deren Erfüllung die Durchführung des Vertrags erst ermöglicht und auf deren Einhaltung du regelmäßig vertrauen darfst. Im Übrigen ist die Haftung bei leichter Fahrlässigkeit ausgeschlossen. Die gesetzlichen Mängelrechte bleiben davon unberührt.",
    ] },
    { titel: "Schlussbestimmungen", text: ["Es gilt deutsches Recht unter Ausschluss des UN-Kaufrechts; zwingende Verbraucherschutzvorschriften des Staates, in dem du deinen gewöhnlichen Aufenthalt hast, bleiben unberührt. Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen."] },
  ];
  return teile.map((t, i) => ({ ...t, titel: `§ ${i + 1} ${t.titel}` }));
}

export const alsText = (a: Abschnitt[]) =>
  a.map((x) => `${x.titel}\n${x.text.map((t) => (Array.isArray(t) ? t.map((z) => `* ${z}`).join("\n") : t)).join("\n\n")}`).join("\n\n");
