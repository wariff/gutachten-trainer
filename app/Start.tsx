"use client";

import Link from "next/link";
import type { OeffentlicherFall } from "@/lib/faelle";
import { FEHLERKATEGORIEN, KATEGORIE_LABEL } from "@/lib/korrektur";
import { hatEntwurf, useLernstand } from "@/lib/speicher";

const TIPPS: Record<string, string> = {
  subsumtion: "Nimm dir pro Merkmal mindestens zwei Sätze Subsumtion vor – Fakt nennen, unter Definition fassen.",
  definition: "Schreib dir für jedes Merkmal die Definition vorab an den Rand, bevor du subsumierst.",
  urteilsstil: "An Problemstellen erst Obersatz und Definition, das Ergebnis kommt zuletzt – Feststellungsstil nur für Unproblematisches.",
  obersatz: "Jeder Prüfungspunkt braucht einen Obersatz im Konjunktiv: Wer, was, von wem, woraus?",
  ergebnis: "Schließe jeden Punkt mit einem klaren Zwischenergebnis im Indikativ ab.",
  aufbau: "Erstelle vor dem Schreiben eine Gliederung mit Anspruchsgrundlagen in der richtigen Reihenfolge.",
  schwerpunkt: "Halte Unproblematisches kurz und investiere die Zeit dort, wo der Sachverhalt Probleme setzt.",
  materiell: "Wiederhole die Grundlagen des Rechtsgebiets, in dem du die meisten Fehler machst.",
  sprache: "Lies deine Lösung einmal laut – lange Schachtelsätze fallen dann sofort auf.",
};

export default function Start({ faelle }: { faelle: OeffentlicherFall[] }) {
  const { profil, verlauf, letzter, geladen, bestwert } = useLernstand();
  const letzterFall = faelle.find((f) => f.id === letzter);
  const bearbeitet = faelle.filter((f) => verlauf[f.id]?.length).length;
  const offen = faelle.filter((f) => !verlauf[f.id]?.length);
  const empfohlen = offen.find((f) => f.id !== letzter) ?? faelle.find((f) => f.id !== letzter);
  const topFehler = FEHLERKATEGORIEN.filter((k) => profil[k]).sort((a, b) => profil[b] - profil[a])[0];
  const neu = geladen && !profil.__versuche && !letzter;
  const besten = Math.max(0, ...faelle.map((f) => bestwert(f.id) ?? 0));

  return (
    <>
      <header className="seitenkopf">
        <div className="eyebrow">{neu ? "Willkommen" : "Willkommen zurück"}</div>
        <h1>Trainer statt Korrektor: Klausuren beim nächsten Mal selbst richtig schreiben.</h1>
        <p className="lead">
          Lade deine Klausur hoch – auch handschriftlich. Der Fall wird in Prüfungsschritte zerlegt, du schreibst die schwachen Stellen
          neu, mit gestuften Hinweisen statt fertiger Lösung. Am Ende: kurze, zeilengenaue Auswertung mit Schweregrad.
        </p>
        <div className="knopfreihe abstand-oben">
          <Link href="/neu" className="primaer">
            Klausur hochladen
          </Link>
          <Link href={`/rep/${faelle[0].id}`} className="sekundaer">
            Rep-Fallbesprechung starten
          </Link>
          <Link href="/faelle" className="sekundaer">
            Übungsfall wählen
          </Link>
        </div>
      </header>

      <div className="start-grid">
        {letzterFall ? (
          <Link href={`/training/${letzterFall.id}`} className="kachel gross">
            <span className="label">Weitermachen</span>
            <strong>{letzterFall.titel}</strong>
            <span className="kachel-meta">
              {letzterFall.rechtsgebiet}
              {bestwert(letzterFall.id) !== null ? ` · Bestwert ${bestwert(letzterFall.id)} P.` : hatEntwurf(letzterFall.id) ? " · Entwurf vorhanden" : ""}
            </span>
            <span className="kachel-pfeil">→</span>
          </Link>
        ) : (
          <Link href={`/training/${faelle[0].id}`} className="kachel gross">
            <span className="label">Loslegen</span>
            <strong>Erster Fall: {faelle[0].titel}</strong>
            <span className="kachel-meta">Ein kurzer Einstieg ins BGB – ca. 15 Minuten</span>
            <span className="kachel-pfeil">→</span>
          </Link>
        )}

        {empfohlen && (
          <Link href={`/training/${empfohlen.id}`} className="kachel">
            <span className="label">{offen.length ? "Empfohlen" : "Wiederholen"}</span>
            <strong>{empfohlen.titel}</strong>
            <span className="kachel-meta">{empfohlen.rechtsgebiet}</span>
            <span className="kachel-pfeil">→</span>
          </Link>
        )}

        <Link href="/profil" className="kachel">
          <span className="label">Fortschritt</span>
          <strong>
            {bearbeitet} von {faelle.length} Fällen
          </strong>
          <span className="minibalken">
            <span style={{ width: `${(bearbeitet / faelle.length) * 100}%` }} />
          </span>
          <span className="kachel-meta">
            {profil.__versuche || 0} Korrekturen{besten ? ` · Bestwert ${besten} P.` : ""}
          </span>
        </Link>
      </div>

      {topFehler && (
        <section className="block">
          <h2 className="label">Fokus für heute</h2>
          <div className="fokus">
            <div>
              <strong>{KATEGORIE_LABEL[topFehler]}</strong>
              <p>{TIPPS[topFehler]}</p>
            </div>
            <Link href="/leitfaden" className="sekundaer">
              Zum Leitfaden
            </Link>
          </div>
        </section>
      )}

      <section className="block">
        <h2 className="label">So funktioniert’s</h2>
        <ol className="ablauf">
          <li>
            <span className="nummer">1</span>
            <strong>Hochladen oder wählen</strong>
            <p>Foto der zurückgegebenen Klausur, PDF, Word – oder ein Übungsfall.</p>
          </li>
          <li>
            <span className="nummer">2</span>
            <strong>Schritt für Schritt neu schreiben</strong>
            <p>Hint-Leiter: Eselsbrücke, Leitfrage, Norm, Satzgerüst – nie die Lösung.</p>
          </li>
          <li>
            <span className="nummer">3</span>
            <strong>Kurz auswerten</strong>
            <p>Höchstens 12 Randbemerkungen mit Schweregrad, Punktespanne, Arbeitsempfehlungen.</p>
          </li>
        </ol>
        <Link href="/faelle" className="primaer">
          Zur Fallbibliothek
        </Link>
      </section>
    </>
  );
}
