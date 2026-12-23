import type { Metadata } from "next";

export const metadata: Metadata = { title: "Über & Datenschutz · Gutachten-Trainer" };

const FAQ = [
  ["Schreibt die KI mir eine Musterlösung?", "Nein. Der Trainer gibt bewusst nur Hinweise, welche Punkte fehlen oder unsauber sind. Ausformulieren musst du selbst – nur so lernst du den Stil."],
  ["Wie verlässlich sind die Punkte?", "Sie sind eine Schätzung. Bei Fällen aus der Bibliothek dient eine Lösungsskizze als Maßstab, bei eigenen Sachverhalten bewertet die KI nach eigenem Fachwissen und ist dort unsicherer."],
  ["Wo werden meine Daten gespeichert?", "Mit Konto werden Entwürfe, Fehlerprofil, Verlauf und laufende Trainings in deinem Konto gespeichert (Server in Frankfurt am Main) und auf all deinen Geräten abgeglichen. Ohne Anmeldung liegen sie nur in deinem Browser – wechselst du Gerät oder Browser oder löschst die Websitedaten, sind sie dann weg."],
  ["Was passiert mit meiner Lösung beim Korrigieren?", "Sachverhalt, Fallfrage und deine Lösung werden zur Korrektur an die Claude-API von Anthropic gesendet. Bitte füge keine personenbezogenen Daten ein."],
  ["Wie viele Korrekturen kann ich machen?", "Aktuell bis zu 10 pro Stunde. Teilst du dir ein Netzwerk (z. B. Uni-WLAN), kann das Limit früher greifen."],
  ["Darf ich das für Hausarbeiten oder Prüfungen nutzen?", "Nein. Der Trainer ist ein Lernwerkzeug für Übungsfälle und keine Rechtsberatung."],
];

export default function Ueber() {
  return (
    <>
      <header className="seitenkopf">
        <div className="eyebrow">Über</div>
        <h1>Über den Gutachten-Trainer</h1>
        <p className="lead">
          Ein Lernwerkzeug für Studierende der Rechtswissenschaft: selbst schreiben, korrigiert werden, besser werden.
        </p>
      </header>

      <section className="faq">
        {FAQ.map(([f, a]) => (
          <details key={f}>
            <summary>{f}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>

      <p className="hint abstand">Keine Rechtsberatung. Punktzahlen sind Schätzungen und ersetzen keine Korrektur durch Lehrende.</p>
    </>
  );
}
