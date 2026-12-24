import type { Metadata } from "next";
import { seiteMeta } from "@/lib/seite";
import { BETREIBER as B } from "@/lib/betreiber";
import { PLAENE, euro } from "@/lib/plaene";
import RechtsSeite from "../RechtsSeite";

export const metadata: Metadata = seiteMeta(
  "AGB · Gutachten-Trainer",
  "Allgemeine Geschäftsbedingungen des Gutachten-Trainers.",
  "/agb"
);

export default function Agb() {
  return (
    <RechtsSeite titel="Allgemeine Geschäftsbedingungen">
      <h2>§ 1 Geltungsbereich</h2>
      <p>Diese AGB gelten für die Nutzung des Gutachten-Trainers, angeboten von {B.name}, {B.anschrift.join(", ")} („Anbieter“). Für Campus-Lizenzen von Hochschulen gilt vorrangig der jeweilige Lizenzvertrag.</p>
      <h2>§ 2 Leistungen</h2>
      <p>
        Der Gutachten-Trainer ist eine Online-Lernplattform zum Üben des juristischen Gutachtenstils mit KI-gestütztem Feedback. Auswertungen, Punkteeinschätzungen und Musterlösungen sind Lernhilfen. Sie sind keine Rechtsberatung, keine verbindliche Bewertung und dürfen nicht zur Bewertung von Prüfungs- oder Studienleistungen eingesetzt werden. Ein bestimmter Lern- oder Prüfungserfolg wird nicht geschuldet.
      </p>
      <h2>§ 3 Konto</h2>
      <p>Für Abonnements ist ein Konto nötig (Login per E-Mail-Link). Zugangsschlüssel sind geheim zu halten und nicht weiterzugeben.</p>
      <h2>§ 4 Abonnements und Preise</h2>
      <ul>
        <li>
          Plus: {euro(PLAENE.plus.preisMonat!)} pro Monat oder {euro(PLAENE.plus.preisJahr!)} pro Jahr; Examen: {euro(PLAENE.examen.preisMonat!)} pro Monat oder {euro(PLAENE.examen.preisJahr!)} pro Jahr. Alle Preise sind Endpreise
          {B.kleinunternehmer ? " (keine Umsatzsteuer gemäß § 19 UStG)" : " inkl. gesetzlicher Umsatzsteuer"}.
        </li>
        <li>Abos verlängern sich automatisch um die gewählte Laufzeit und sind jederzeit zum Ende des Abrechnungszeitraums kündbar (über „Abo verwalten“).</li>
        <li>Die Zahlung erfolgt im Voraus über Stripe. Monatliche Kontingente (z. B. Anzahl der Auswertungen) ergeben sich aus der Preisseite und verfallen am Monatsende.</li>
        <li>Zusätzlich gilt je Konto eine monatliche Obergrenze für die Rechenkosten der KI-Funktionen: {euro(PLAENE.free.deckelCent / 100)} in Free, {euro(PLAENE.plus.deckelCent / 100)} in Plus und {euro(PLAENE.examen.deckelCent / 100)} in Examen. Ist sie erreicht, stehen die KI-Funktionen erst im nächsten Kalendermonat wieder zur Verfügung; alle übrigen Funktionen und gespeicherten Texte bleiben nutzbar. Der aktuelle Stand ist in den Einstellungen einsehbar.</li>
      </ul>
      <h2>§ 5 Widerrufsrecht für Verbraucher:innen</h2>
      <p>
        Du kannst deinen Vertrag binnen 14 Tagen ohne Angabe von Gründen widerrufen. Die Frist beginnt mit Vertragsschluss. Zur Ausübung genügt eine eindeutige Erklärung (z. B. E-Mail an {B.email}). Im Fall des Widerrufs erstatten wir alle Zahlungen unverzüglich, spätestens binnen 14 Tagen. Hast du verlangt, dass die Leistung während der Widerrufsfrist beginnt, zahlst du einen angemessenen Betrag für die bis zum Widerruf erbrachten Leistungen. [Muster-Widerrufsformular und Belehrung anwaltlich prüfen lassen.]
      </p>
      <h2>§ 6 Pflichten der Nutzer:innen</h2>
      <p>Untersagt sind insbesondere: die Nutzung für Prüfungs- oder Hausarbeitsleistungen entgegen der jeweiligen Prüfungsordnung, das Hochladen fremder urheberrechtlich geschützter Klausuren ohne Berechtigung, Versuche, Schutzmechanismen zu umgehen, sowie automatisierte Massenabfragen.</p>
      <h2>§ 7 Haftung</h2>
      <p>Der Anbieter haftet unbeschränkt bei Vorsatz und grober Fahrlässigkeit sowie bei Verletzung von Leben, Körper oder Gesundheit. Bei leichter Fahrlässigkeit haftet er nur bei Verletzung wesentlicher Vertragspflichten, begrenzt auf den vertragstypischen, vorhersehbaren Schaden. Für die inhaltliche Richtigkeit KI-erstellter Lerninhalte wird keine Gewähr übernommen.</p>
      <h2>§ 8 Schlussbestimmungen</h2>
      <p>Es gilt deutsches Recht unter Ausschluss des UN-Kaufrechts; zwingende Verbraucherschutzvorschriften des Aufenthaltsstaats bleiben unberührt.</p>
      <p className="hint">Stand: {B.stand}</p>
    </RechtsSeite>
  );
}
