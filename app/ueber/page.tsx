import type { Metadata } from "next";
import { PLAENE } from "@/lib/plaene";
import JsonLd from "../JsonLd";
import { seiteMeta } from "@/lib/seite";

export const metadata: Metadata = seiteMeta(
  "Über den Gutachten-Trainer: So funktioniert die KI-Korrektur",
  "Wie der Gutachten-Trainer Jura-Klausuren im Gutachtenstil korrigiert, was mit deinen Daten passiert und wofür du ihn nutzen darfst – Antworten auf häufige Fragen.",
  "/ueber"
);

const FAQ = [
  ["Schreibt die KI mir eine Musterlösung?", "Nicht vorab. Beim Schreiben gibt der Trainer bewusst nur Hinweise, welche Punkte fehlen oder unsauber sind. Ausformulieren musst du selbst, nur so lernst du den Stil. Erst nach deiner eigenen Abgabe kannst du in Plus und Examen bei Fällen aus der Bibliothek eine geprüfte Musterlösung zum Vergleich aufdecken."],
  ["Wie verlässlich sind die Punkte?", "Sie sind eine Schätzung. Bei Fällen aus der Bibliothek dient eine Lösungsskizze als Maßstab, bei eigenen Sachverhalten bewertet die KI nach eigenem Fachwissen und ist dort unsicherer."],
  ["Wo werden meine Daten gespeichert?", "Mit Konto werden Entwürfe, Fehlerprofil, Verlauf und laufende Trainings in deinem Konto gespeichert (Server in Frankfurt am Main) und auf all deinen Geräten abgeglichen. Ohne Anmeldung liegen sie nur in deinem Browser: Wechselst du Gerät oder Browser oder löschst die Websitedaten, sind sie dann weg."],
  ["Was passiert mit meiner Lösung beim Korrigieren?", "Sachverhalt, Fallfrage und deine Lösung werden zur Korrektur an die Claude-API von Anthropic gesendet. Bitte füge keine personenbezogenen Daten ein."],
  ["Wie viele Korrekturen kann ich machen?", `Das hängt vom Plan ab: Free enthält ${PLAENE.free.limits.auswertung} Kurzkorrekturen pro Monat, Plus ${PLAENE.plus.limits.auswertung} und Examen ${PLAENE.examen.limits.auswertung} vollständige Korrekturen pro Monat. Die genauen Umfänge stehen auf der Preisseite.`],
  ["Darf ich das für Hausarbeiten oder Prüfungen nutzen?", "In Prüfungen nicht. Bei laufenden Hausarbeiten gibt es bewusst nur methodische Hinweise und keine inhaltliche Lösung. Beachte die Regeln deiner Hochschule und deine Eigenständigkeitserklärung. Der Trainer ist ein Lernwerkzeug und keine Rechtsberatung."],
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
