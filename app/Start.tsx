"use client";

import Link from "next/link";
import type { OeffentlicherFall } from "@/lib/faelle";
import { FEHLERKATEGORIEN, KATEGORIE_LABEL } from "@/lib/korrektur";
import { useEffect, useState } from "react";
import { beimScrollenEinblenden } from "@/lib/bewegung";
import { hatEntwurf, useLernstand } from "@/lib/speicher";
import Einblick from "./Einblick";

const TIPPS: Record<string, string> = {
  subsumtion:
    "Nimm dir pro Merkmal mindestens zwei Sätze Subsumtion vor – Fakt nennen, unter Definition fassen.",
  definition:
    "Schreib dir für jedes Merkmal die Definition vorab an den Rand, bevor du subsumierst.",
  urteilsstil:
    "An Problemstellen erst Obersatz und Definition, das Ergebnis kommt zuletzt – Feststellungsstil nur für Unproblematisches.",
  obersatz:
    "Jeder Prüfungspunkt braucht einen Obersatz im Konjunktiv: Wer, was, von wem, woraus?",
  ergebnis:
    "Schließe jeden Punkt mit einem klaren Zwischenergebnis im Indikativ ab.",
  aufbau:
    "Erstelle vor dem Schreiben eine Gliederung mit Anspruchsgrundlagen in der richtigen Reihenfolge.",
  schwerpunkt:
    "Halte Unproblematisches kurz und investiere die Zeit dort, wo der Sachverhalt Probleme setzt.",
  materiell:
    "Wiederhole die Grundlagen des Rechtsgebiets, in dem du die meisten Fehler machst.",
  sprache:
    "Lies deine Lösung einmal laut – lange Schachtelsätze fallen dann sofort auf.",
};

const TITEL =
  "Trainer statt Korrektor: Klausuren beim nächsten Mal selbst richtig schreiben.";

export default function Start({ faelle }: { faelle: OeffentlicherFall[] }) {
  const { profil, verlauf, letzter, geladen, bestwert } = useLernstand();
  const letzterFall = faelle.find((f) => f.id === letzter);
  const bearbeitet = faelle.filter((f) => verlauf[f.id]?.length).length;
  const offen = faelle.filter((f) => !verlauf[f.id]?.length);
  // Nicht denselben Fall wie in der großen Kachel empfehlen (ohne letzten Fall zeigt sie den ersten).
  const grosseKachel = letzter ?? faelle[0].id;
  const empfohlen =
    offen.find((f) => f.id !== grosseKachel) ??
    faelle.find((f) => f.id !== grosseKachel);
  const topFehler = FEHLERKATEGORIEN.filter((k) => profil[k]).sort(
    (a, b) => profil[b] - profil[a],
  )[0];
  // Vor dem Laden (Server, Suchmaschinen) als neu behandeln – die meisten Besucher sind neu.
  const neu = !geladen || (!profil.__versuche && !letzter);
  const besten = Math.max(0, ...faelle.map((f) => bestwert(f.id) ?? 0));
  // „So funktioniert’s“ erscheint beim Hinscrollen
  useEffect(
    () =>
      beimScrollenEinblenden([
        ...document.querySelectorAll<HTMLElement>(".ablauf li"),
      ]),
    [],
  );
  // Anmeldestatus: bis zur Antwort (und für Suchmaschinen) als nicht angemeldet behandeln.
  const [angemeldet, setAngemeldet] = useState(false);
  useEffect(() => {
    fetch("/api/auth/ich")
      .then((r) => r.json())
      .then((d: { angemeldet?: boolean }) => setAngemeldet(!!d.angemeldet))
      .catch(() => {});
  }, []);

  return (
    <>
      <header className="seitenkopf">
        <div className="eyebrow">
          {neu ? "Gutachtenstil üben mit KI" : "Willkommen zurück"}
        </div>
        <h1 className="wortweise" aria-label={TITEL}>
          {TITEL.split(" ").map((w, i) => (
            <span key={i} aria-hidden style={{ ["--i" as string]: i }}>
              {w}{" "}
            </span>
          ))}
        </h1>
        <p className="lead">
          Löse Übungsfälle oder lade deine eigene Klausur hoch – im Examen-Plan
          auch handschriftlich. Der Fall wird in Prüfungsschritte zerlegt, du
          schreibst die schwachen Stellen neu, mit gestuften Hinweisen statt
          fertiger Lösung. Am Ende: zeilengenaue Auswertung mit Schweregrad.
        </p>
        {angemeldet ? (
          <div className="knopfreihe abstand-oben">
            {neu ? (
              <Link href={`/training/${faelle[0].id}`} className="primaer">
                Mit dem ersten Fall starten
              </Link>
            ) : (
              <Link href="/neu" className="primaer">
                Eigene Klausur hochladen
              </Link>
            )}
            <Link href="/faelle" className="sekundaer">
              Übungsfall wählen
            </Link>
            <Link href={`/rep/${faelle[0].id}`} className="textlink">
              Fall mit dem KI-Repetitor besprechen →
            </Link>
          </div>
        ) : (
          <div className="konto-cta abstand-oben">
            <Link
              href="/anmelden?modus=registrieren"
              className="primaer gross pulsieren"
            >
              Kostenlos Konto erstellen
            </Link>
            <p className="konto-cta-vorteile">
              <span>✓ Ohne Zahlungsdaten</span>
              <span>✓ 3 Kurzkorrekturen pro Monat</span>
              <span>✓ Lernstand auf allen Geräten</span>
            </p>
            <p className="konto-cta-login">
              Schon ein Konto?{" "}
              <Link href="/anmelden" className="textlink">
                Anmelden
              </Link>
            </p>
          </div>
        )}
      </header>

      {!angemeldet && <Einblick />}

      <div className="start-grid">
        {angemeldet && (
          <>
            {letzterFall ? (
              <Link
                href={`/training/${letzterFall.id}`}
                className="kachel gross"
              >
                <span className="label">Weitermachen</span>
                <strong>{letzterFall.titel}</strong>
                <span className="kachel-meta">
                  {letzterFall.rechtsgebiet}
                  {bestwert(letzterFall.id) !== null
                    ? ` · Bestwert ${bestwert(letzterFall.id)} P.`
                    : hatEntwurf(letzterFall.id)
                      ? " · Entwurf vorhanden"
                      : ""}
                </span>
                <span className="kachel-pfeil">→</span>
              </Link>
            ) : (
              <Link href={`/training/${faelle[0].id}`} className="kachel gross">
                <span className="label">Loslegen</span>
                <strong>Erster Fall: {faelle[0].titel}</strong>
                <span className="kachel-meta">
                  Ein kurzer Einstieg ins BGB – ca. 15 Minuten
                </span>
                <span className="kachel-pfeil">→</span>
              </Link>
            )}

            {empfohlen && (
              <Link href={`/training/${empfohlen.id}`} className="kachel">
                <span className="label">
                  {offen.length ? "Empfohlen" : "Wiederholen"}
                </span>
                <strong>{empfohlen.titel}</strong>
                <span className="kachel-meta">{empfohlen.rechtsgebiet}</span>
                <span className="kachel-pfeil">→</span>
              </Link>
            )}
          </>
        )}

        {neu ? (
          <Link href="/preise" className="kachel">
            <span className="label">Kostenlos</span>
            <strong>3 Kurzkorrekturen pro Monat</strong>
            <span className="kachel-meta">
              Ohne Zahlungsdaten – vollständige Korrektur mit Plus oder Examen
            </span>
            <span className="kachel-pfeil">→</span>
          </Link>
        ) : (
          <Link href="/profil" className="kachel">
            <span className="label">Fortschritt</span>
            <strong>
              {bearbeitet} von {faelle.length} Fällen
            </strong>
            <span className="minibalken">
              <span
                style={{ width: `${(bearbeitet / faelle.length) * 100}%` }}
              />
            </span>
            <span className="kachel-meta">
              {profil.__versuche || 0} Korrekturen
              {besten ? ` · Bestwert ${besten} P.` : ""}
            </span>
          </Link>
        )}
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
            <p>
              Ein Übungsfall oder deine eigene Klausur als Text, PDF oder Word –
              im Examen-Plan auch als Foto.
            </p>
          </li>
          <li>
            <span className="nummer">2</span>
            <strong>Schritt für Schritt neu schreiben</strong>
            <p>
              Hinweis-Leiter: Eselsbrücke, Leitfrage, Norm, Satzgerüst – nie die
              fertige Lösung.
            </p>
          </li>
          <li>
            <span className="nummer">3</span>
            <strong>Kurz auswerten</strong>
            <p>
              Zeilengenaue Randbemerkungen mit Schweregrad, Punktespanne und
              Arbeitsempfehlungen.
            </p>
          </li>
        </ol>
        {angemeldet ? (
          <Link href="/faelle" className="primaer">
            Zur Fallbibliothek
          </Link>
        ) : (
          <Link href="/anmelden?modus=registrieren" className="primaer">
            Kostenlos Konto erstellen
          </Link>
        )}
      </section>
    </>
  );
}
