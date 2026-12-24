import type { Metadata } from "next";
import { seiteMeta } from "@/lib/seite";
import { BETREIBER as B } from "@/lib/betreiber";
import RechtsSeite from "../RechtsSeite";

export const metadata: Metadata = seiteMeta(
  "Datenschutz · Gutachten-Trainer",
  "Datenschutzerklärung des Gutachten-Trainers: welche Daten wir verarbeiten, wozu und wie lange.",
  "/datenschutz"
);

export default function Datenschutz() {
  return (
    <RechtsSeite titel="Datenschutzerklärung">
      <h2>1. Verantwortlicher</h2>
      <p>
        {B.name}, {B.anschrift.join(", ")}, E-Mail: {B.email}
      </p>
      <h2>2. Welche Daten wir verarbeiten und warum</h2>
      <ul>
        <li>
          <b>Konto:</b> E-Mail-Adresse für den Login per E-Mail-Link; Sitzungs-Cookie sowie ein Merker im Browser, dass du angemeldet bist (beides nur technisch notwendig). Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
        </li>
        <li>
          <b>Lerninhalte:</b> Deine Lösungen, Gliederungen, Gespräche mit dem Repetitor/Tutor, Fehlerprofil und Lernstand, um dir Feedback zu geben und das Training anzupassen. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
        </li>
        <li>
          <b>Uploads:</b> Hochgeladene Dateien (PDF, Word, Fotos) werden nur zur Texterkennung verarbeitet und nicht gespeichert.
        </li>
        <li>
          <b>Abo und Zahlung:</b> Über Stripe; wir erhalten Abo-Status und Kundennummer, keine vollständigen Zahlungsdaten. Rechtsgrundlage: Art. 6 Abs. 1 lit. b und c DSGVO.
        </li>
        <li>
          <b>Widerruf und Kündigung:</b> Nutzt du unsere Online-Formulare, speichern wir Name, E-Mail-Adresse, Vertrag, deine Angaben und den Zeitpunkt des Eingangs, um deine Erklärung zu bearbeiten und den Eingang zu bestätigen. Rechtsgrundlage: Art. 6 Abs. 1 lit. b und c DSGVO.
        </li>
        <li>
          <b>Missbrauchsschutz:</b> IP-Adresse für Nutzungslimits, kurzzeitig im Arbeitsspeicher. Für die Begrenzung kostenloser KI-Auswertungen pro Gerät bilden wir aus IP-Adresse und Browserkennung eine verschlüsselte Tageskennung (die IP-Adresse selbst speichern wir nicht) und löschen sie nach spätestens drei Tagen. Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO.
        </li>
        <li>
          <b>Besucherstatistik:</b> Wir zählen Besuche ohne Cookies und ohne Speicherung im Browser. Aus IP-Adresse und Browserkennung bilden wir eine verschlüsselte Tageskennung, um Mehrfachaufrufe zu erkennen; IP-Adressen speichern wir dafür nicht. Kennungen früherer Tage löschen wir beim nächsten Seitenaufruf, übrig bleiben nur Summen. Außerdem zählen wir, über welche Plattform oder Website Besuche kommen und wie viele neue Konten daraus entstehen; auch davon bleiben nur Tagessummen ohne Bezug zu deinem Konto. Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (Interesse an der Reichweitenmessung).
        </li>
        <li>
          <b>Newsletter:</b> Nur wenn du ausdrücklich zustimmst, nutzen wir deine bestätigte E-Mail-Adresse für unseren Newsletter. Zum Nachweis speichern wir Zeitpunkt und Wortlaut deiner Einwilligung. Setzt du den Haken schon beim Registrieren, merkt sich dein Browser das, bis du deine Adresse bestätigt hast. Du kannst jederzeit für die Zukunft widerrufen, über den Link in jeder Mail oder in den Einstellungen. Rechtsgrundlage: Art. 6 Abs. 1 lit. a DSGVO, für den Nachweis lit. f DSGVO.
        </li>
        <li>
          <b>Warteliste:</b> Trägst du dich ein, speichern wir deine E-Mail-Adresse sowie Zeitpunkt und Wortlaut deiner Einwilligung, um dir zum Start zu schreiben und dir den früheren Zugang zu geben. Bestätigst du die Adresse nicht, wird sie 14 Tage nach unserer Bestätigungsmail zur Löschung fällig und bei der nächsten Eintragung entfernt. Über den Link in jeder Mail kannst du jederzeit für die Zukunft widerrufen, dann löschen wir den Eintrag sofort. Rechtsgrundlage: Art. 6 Abs. 1 lit. a DSGVO, für den Nachweis lit. f DSGVO.
        </li>
        <li>
          <b>Campus-Lizenzen:</b> Bei Teilnahme über deine Hochschule sehen Lehrende deine E-Mail-Adresse und Rolle sowie anonymisierte Statistiken ab 5 aktiven Teilnehmenden – keine Einzelergebnisse.
        </li>
      </ul>
      <h2>3. Empfänger und Auftragsverarbeiter</h2>
      <ul>
        <li>Supabase (Datenbank und Login, Serverstandort Frankfurt am Main, EU)</li>
        <li>Vercel (Hosting der Web-App)</li>
        <li>Anthropic (KI-Verarbeitung von Lösungen und Gesprächen; Übermittlung in die USA auf Grundlage des EU-US Data Privacy Framework bzw. Standardvertragsklauseln; keine Nutzung zum Training)</li>
        <li>Mistral AI (Texterkennung von Scans, EU), sofern genutzt</li>
        <li>Stripe (Zahlungsabwicklung)</li>
        <li>Resend (Versand von E-Mails, Übermittlung in die USA möglich)</li>
      </ul>
      <p>Mit allen Auftragsverarbeitern bestehen bzw. werden Verträge nach Art. 28 DSGVO geschlossen. [Bitte Stand prüfen.]</p>
      <h2>4. KI-gestützte Auswertung</h2>
      <p>Auswertungen, Hinweise und Gespräche werden von KI-Systemen erstellt (Art. 50 KI-VO). Sie sind Übungseinschätzungen ohne rechtliche Wirkung; eine automatisierte Entscheidung im Sinne von Art. 22 DSGVO findet nicht statt.</p>
      <h2>5. Speicherdauer</h2>
      <p>Kontodaten und Lernstand speichern wir, bis du dein Konto oder einzelne Daten löschst. Zahlungsbezogene Daten sowie Widerrufe und Kündigungen bewahren wir nach den gesetzlichen Aufbewahrungsfristen auf.</p>
      <h2>6. Deine Rechte</h2>
      <p>
        Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch (Art. 15–21 DSGVO) sowie auf Beschwerde bei einer Datenschutzaufsichtsbehörde. Export und Löschung findest du unter
        „Einstellungen & Daten“; ansonsten genügt eine E-Mail an {B.email}.
      </p>
      <h2>7. Bitte beachten</h2>
      <p>Füge keine personenbezogenen Daten Dritter in Sachverhalte oder Lösungen ein.</p>
      <p className="hint">Stand: {B.stand}</p>
    </RechtsSeite>
  );
}
