import type { Metadata } from "next";
import JsonLd from "../JsonLd";
import { seiteMeta } from "@/lib/seite";

export const metadata: Metadata = seiteMeta(
  "Über den Gutachten-Trainer: So funktioniert die KI-Korrektur",
  "Wie der Gutachten-Trainer Jura-Klausuren im Gutachtenstil korrigiert, was mit deinen Daten passiert und wofür du ihn nutzen darfst – Antworten auf häufige Fragen.",
  "/ueber"
);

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
      <JsonLd
        daten={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map(([f, a]) => ({ "@type": "Question", name: f, acceptedAnswer: { "@type": "Answer", text: a } })),
        }}
      />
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
