"use client";

import Link from "next/link";
import { useState } from "react";

type Bemerkung = { schwere: "gravierend" | "mittel" | "positiv"; titel: string; text: string };

const ANFANG = {
  satz: "B hat einen Anspruch auf das Fahrrad, weil A es ihm verkauft hat.",
  rand: {
    schwere: "gravierend",
    titel: "Urteilsstil",
    text: "Du nennst das Ergebnis, bevor du geprüft hast. Am Anfang steht eine Hypothese: Wer könnte was von wem woraus verlangen?",
  } as Bemerkung,
};

const FASSUNGEN: { satz: string; rand: Bemerkung }[] = [
  {
    satz: "B könnte das Fahrrad bekommen, wenn der Vertrag mit A wirksam ist.",
    rand: { schwere: "mittel", titel: "Fast", text: "Der Konjunktiv stimmt. Es fehlt aber die Anspruchsgrundlage. „Bekommen“ sagt außerdem nicht, was B rechtlich verlangt." },
  },
  {
    satz: "B könnte gegen A einen Anspruch auf Übergabe und Übereignung des Fahrrads aus § 433 Abs. 1 S. 1 BGB haben.",
    rand: { schwere: "positiv", titel: "Sauberer Obersatz", text: "Wer, von wem, was und woraus: alles da, und das Ergebnis bleibt offen. Als Nächstes prüfst du, ob ein Kaufvertrag zustande gekommen ist." },
  },
  {
    satz: "Es ist zu prüfen, ob A und B einen Kaufvertrag über das Fahrrad geschlossen haben.",
    rand: { schwere: "mittel", titel: "Zu früh und Floskel", text: "Der Kaufvertrag ist erst der nächste Schritt. Vorher muss klar sein, welchen Anspruch B haben könnte. „Es ist zu prüfen“ kannst du streichen." },
  },
];

/** Mini-Übung auf der Startseite: einen Obersatz verbessern. Feste Antworten, kein KI-Aufruf, kein Konto. */
export default function ObersatzProbe() {
  const [wahl, setWahl] = useState<number | null>(null);
  const { satz, rand } = wahl === null ? ANFANG : FASSUNGEN[wahl];
  const richtig = rand.schwere === "positiv";
  return (
    <section className="block probe" aria-labelledby="h-probe">
      <h2 id="h-probe" className="label">Probier es aus: Welcher Obersatz ist besser?</h2>
      <p className="probe-fall">
        A bietet B sein Fahrrad für 300 € an, B sagt zu. Am nächsten Tag will A es lieber behalten. Kann B das Fahrrad verlangen?
      </p>
      <div className="korrigiert" aria-live="polite">
        <div className={`zeile s-${rand.schwere}`}>
          <span className="nr" aria-hidden>1</span>
          <span className="text">{satz}</span>
          <span className="rand">
            <span key={wahl ?? "anfang"} className={`rb ${rand.schwere}`}>
              <b>{rand.titel}</b>
              {rand.text}
            </span>
          </span>
        </div>
      </div>
      <div className="probe-wahl" role="group" aria-label="Fassungen zur Auswahl">
        {FASSUNGEN.map((f, i) => (
          <button key={f.satz} type="button" className={`niveau ${wahl === i ? "an" : ""}`} aria-pressed={wahl === i} onClick={() => setWahl(i)}>
            {f.satz}
          </button>
        ))}
      </div>
      <p className="probe-weiter">
        {richtig ? (
          <Link href="/training/bgb-kaufvertrag-fahrrad" className="sekundaer">Diesen Fall ansehen</Link>
        ) : (
          <span className="hint">Wähl eine Fassung, dann steht die Anmerkung am Rand. So sieht auch die Korrektur deiner eigenen Texte aus.</span>
        )}
      </p>
    </section>
  );
}
