"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { FallKarte } from "@/lib/faelle";
import { vorschau } from "@/lib/vorschau-faelle";
import { gebiet, NIVEAU_LABEL, unterGebiet } from "@/lib/format";
import { FEHLERKATEGORIEN, KATEGORIE_LABEL } from "@/lib/korrektur";
import { naechsteFaelle } from "@/lib/naechste-faelle";
import { KONTO_HINWEIS } from "@/lib/seite";
import { hatEntwurf, useLernstand } from "@/lib/speicher";
import Einblick from "./Einblick";
import FallZeile from "./FallZeile";
import ObersatzProbe from "./ObersatzProbe";
import { usePhase } from "./StartPhase";
import Warteliste from "./Warteliste";
import { START_TEXT } from "@/lib/start";

const TIPPS: Record<string, string> = {
  subsumtion:
    "Schreib zu jedem Merkmal mindestens zwei Sätze Subsumtion: erst die Tatsache aus dem Sachverhalt, dann warum sie unter die Definition passt.",
  definition:
    "Notiere die Definition jedes Merkmals am Rand, bevor du anfängst zu subsumieren.",
  urteilsstil:
    "An Problemstellen kommen Obersatz und Definition zuerst, das Ergebnis zuletzt. Den Feststellungsstil brauchst du nur für Unproblematisches.",
  obersatz:
    "Beginne jeden Prüfungspunkt mit einem Obersatz im Konjunktiv: Wer will was von wem woraus?",
  ergebnis:
    "Schließ jeden Punkt mit einem Zwischenergebnis im Indikativ ab.",
  aufbau:
    "Schreib vor dem Ausformulieren eine Gliederung mit den Anspruchsgrundlagen in der richtigen Reihenfolge.",
  schwerpunkt:
    "Halte Unproblematisches kurz und nimm dir die Zeit dort, wo der Sachverhalt Fragen aufwirft.",
  materiell:
    "Wiederhole die Grundlagen des Rechtsgebiets, in dem du die meisten Fehler machst.",
  sprache:
    "Lies deine Lösung einmal laut. Lange Schachtelsätze fallen dann sofort auf.",
};

const TITEL =
  "Trainer statt Korrektor: Klausuren beim nächsten Mal selbst richtig schreiben.";

export default function Start({ faelle }: { faelle: FallKarte[] }) {
  // Server und Suchmaschinen sehen die Gästeseite. Wer zuletzt angemeldet war, bekommt sofort seine
  // Übersicht; die Antwort des Servers korrigiert das bei Bedarf.
  const [angemeldet, setAngemeldet] = useState(false);
  useEffect(() => {
    try {
      if (localStorage.getItem(KONTO_HINWEIS)) setAngemeldet(true);
    } catch {
      /* Speicher nicht verfügbar */
    }
    fetch("/api/auth/ich")
      .then((r) => r.json())
      .then((d: { angemeldet?: boolean }) => setAngemeldet(!!d.angemeldet))
      .catch(() => {});
  }, []);
  return angemeldet ? <Uebersicht faelle={faelle} /> : <Gast faelle={faelle} />;
}

function Gast({ faelle }: { faelle: FallKarte[] }) {
  const offen = usePhase() === "offen";
  return (
    <div className="nur-gast">
      <header className="seitenkopf">
        <h1 className="wortweise" aria-label={TITEL}>
          {TITEL.split(" ").map((w, i) => (
            <span key={i} aria-hidden style={{ ["--i" as string]: i }}>
              {w}{" "}
            </span>
          ))}
        </h1>
        <p className="lead">
          Du löst Übungsfälle oder deine eigene Klausur. Hängst du fest, gibt es
          gestufte Hinweise statt einer fertigen Lösung. Am Ende korrigiert die
          KI Zeile für Zeile, mit Randbemerkungen und einer Punktespanne von 0
          bis 18.
        </p>
        {!offen && <div className="abstand-oben"><Warteliste /></div>}
        {offen && <div className="konto-cta abstand-oben">
          <Link
            href="/registrieren"
            className="primaer gross pulsieren"
          >
            Kostenlos Konto erstellen
          </Link>
          <ul className="konto-cta-vorteile">
            {[
              "Ohne Zahlungsdaten",
              "3 Kurzkorrekturen pro Monat",
              "Lernstand auf allen Geräten",
            ].map((v) => (
              <li key={v} className="haken">
                {v}
              </li>
            ))}
          </ul>
          <p className="konto-cta-login">
            Schon ein Konto?{" "}
            <Link href="/anmelden" className="textlink">
              Anmelden
            </Link>
          </p>
        </div>}
      </header>

      <ObersatzProbe />

      <Einblick />

      <section className="block">
        <div className="kopf">
          <h2 className="label">Fälle aus allen drei Rechtsgebieten</h2>
          <Link
            href={offen ? "/registrieren?weiter=%2Ffaelle" : "/faelle"}
            className="textlink"
          >
            {offen ? `Alle ${faelle.length} Fälle mit Konto` : `Alle ${faelle.length} Fälle ab dem ${START_TEXT}`}
          </Link>
        </div>
        <ul className="fallliste">
          {vorschau(faelle).map((f) => (
            <FallZeile
              key={f.id}
              fall={f}
              text={f.fallfrage}
              mitGebiet
              stand=""
            />
          ))}
        </ul>
      </section>

      <section className="block">
        <h2 className="label">So arbeitest du mit dem Trainer</h2>
        <dl className="angaben">
          <div>
            <dt>Üben</dt>
            <dd>
              Geführt in Prüfungsschritten, im Gespräch mit dem Repetitor oder
              frei wie in der Klausur. Die Hinweise kommen in vier Stufen, von
              der Eselsbrücke bis zum Satzgerüst. Die fertige Lösung ist nie
              dabei.
            </dd>
          </div>
          <div>
            <dt>Auswerten</dt>
            <dd>
              Jede Anmerkung steht an der Zeile, auf die sie sich bezieht, und
              sagt, wie schwer der Fehler wiegt. Dazu bekommst du eine
              Punktespanne und Empfehlungen für die Nachbereitung.
            </dd>
          </div>
          <div>
            <dt>Eigene Klausuren</dt>
            <dd>
              Text fügst du in jedem Plan ein. PDF und Word lädst du mit Plus hoch,
              Fotos deiner Handschrift mit dem Examen-Plan.
            </dd>
          </div>
          <div>
            <dt>Kosten</dt>
            <dd>
              Drei Kurzkorrekturen im Monat sind kostenlos. Die vollständige
              Korrektur gibt es mit Plus oder Examen.{" "}
              <Link href="/preise" className="textlink">
                Preise ansehen
              </Link>
            </dd>
          </div>
        </dl>
        <Link
          href={offen ? "/registrieren" : "/warteliste"}
          className="primaer nach-liste"
        >
          {offen ? "Kostenlos Konto erstellen" : "Auf die Warteliste"}
        </Link>
      </section>
    </div>
  );
}

const GRUND = {
  weitermachen: "Hier warst du zuletzt",
  neu: "Als Nächstes",
  wiederholen: "Zum Wiederholen",
} as const;

function Uebersicht({ faelle }: { faelle: FallKarte[] }) {
  const { profil, verlauf, letzter, geladen, bestwert } = useLernstand();
  const bearbeitet = faelle.filter((f) => verlauf[f.id]?.length).length;
  const versuche = profil.__versuche || 0;
  const neu = !versuche && !letzter;
  const besten = Math.max(0, ...faelle.map((f) => bestwert(f.id) ?? 0));
  const { haupt, weitere, alleFertig } = naechsteFaelle(
    faelle,
    verlauf,
    letzter,
  );
  const topFehler = FEHLERKATEGORIEN.filter((k) => profil[k]).sort(
    (a, b) => profil[b] - profil[a],
  )[0];
  const entwurf = (id: string) =>
    geladen && bestwert(id) === null && hatEntwurf(id);
  const f = haupt.fall;
  const punkte = bestwert(f.id);

  return (
    <>
      <header className="seitenkopf">
        <h1>{neu ? "Dein erster Fall" : "Dein Training"}</h1>
        {!neu && (
          <ul className="meta">
            <li>
              <b>
                {bearbeitet} von {faelle.length}
              </b>{" "}
              Fällen bearbeitet
            </li>
            <li>
              <b>{versuche}</b> {versuche === 1 ? "Korrektur" : "Korrekturen"}
            </li>
            {besten > 0 && (
              <li>
                Bestwert <b>{besten} Punkte</b>
              </li>
            )}
          </ul>
        )}
      </header>

      <section className="weiter">
        <div>
          <span className="label">
            {neu ? "Ein kurzer Einstieg, etwa 15 Minuten" : GRUND[haupt.grund]}
          </span>
          <h2>{f.titel}</h2>
          <ul className="meta">
            <li>
              {[gebiet(f.rechtsgebiet), unterGebiet(f.rechtsgebiet)]
                .filter(Boolean)
                .join(", ")}
            </li>
            {f.schwierigkeit && <li>{NIVEAU_LABEL[f.schwierigkeit]}</li>}
            {punkte !== null && <li>Bestwert {punkte} Punkte</li>}
            {entwurf(f.id) && <li>Entwurf vorhanden</li>}
          </ul>
          <p className="weiter-frage">{f.fallfrage}</p>
        </div>
        <div className="knopfreihe">
          <Link href={`/training/${f.id}`} className="primaer">
            {haupt.grund === "weitermachen" ? "Weitermachen" : "Fall starten"}
          </Link>
          <Link href={`/rep/${f.id}`} className="sekundaer">
            Mit dem Repetitor
          </Link>
        </div>
      </section>

      {topFehler && (
        <section className="merkzettel">
          <div>
            <strong>
              Dein häufigster Fehler: {KATEGORIE_LABEL[topFehler]}
            </strong>
            <p>{TIPPS[topFehler]}</p>
          </div>
          <Link href="/profil" className="textlink">
            Zum Fehlerprofil
          </Link>
        </section>
      )}

      <section className="block">
        <div className="kopf">
          <h2 className="label">
            {alleFertig ? "Alle Fälle bearbeitet, jetzt wiederholen" : "Danach"}
          </h2>
          <Link href="/faelle" className="textlink">
            Alle {faelle.length} Fälle
          </Link>
        </div>
        {alleFertig && (
          <p className="fliesstext abstand-unten">
            Du hast jeden Fall mindestens einmal geschrieben. Am meisten bringt
            jetzt ein zweiter Durchgang mit den schwächsten Fällen. Neuen Stoff
            holst du dir mit einer eigenen Klausur.
          </p>
        )}
        <ul className="fallliste">
          {weitere.map((v) => (
            <FallZeile
              key={v.fall.id}
              fall={v.fall}
              text={v.fall.fallfrage}
              bestwert={bestwert(v.fall.id)}
              entwurf={entwurf(v.fall.id)}
              mitGebiet
            />
          ))}
          <li>
            <Link href="/neu" className="fallzeile eigen">
              <span className="punkt entwurf" aria-hidden />
              <span className="fz-titel">
                <strong>Eigene Klausur hochladen</strong>
                <span className="fz-text">
                  Sachverhalt und, wenn du magst, deine Bearbeitung
                </span>
              </span>
            </Link>
          </li>
        </ul>
      </section>
    </>
  );
}
