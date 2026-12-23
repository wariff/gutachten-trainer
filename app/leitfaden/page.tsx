import type { Metadata } from "next";
import { seiteMeta } from "@/lib/seite";
import Link from "next/link";
import { KATEGORIE_LABEL, FEHLERKATEGORIEN } from "@/lib/korrektur";

export const metadata: Metadata = seiteMeta(
  "Gutachtenstil-Leitfaden: Obersatz, Definition, Subsumtion",
  "Der Gutachtenstil Schritt für Schritt: Obersatz, Definition, Subsumtion und Ergebnis – mit Formulierungshilfen, typischen Fehlern und Übungsfällen.",
  "/leitfaden"
);

const SCHRITTE = [
  ["Obersatz", "Formuliere die zu prüfende Hypothese im Konjunktiv: Wer will was von wem woraus?", "„B könnte gegen A einen Anspruch auf … aus § 433 I 1 BGB haben.“"],
  ["Definition", "Bestimme abstrakt, was das Tatbestandsmerkmal bedeutet – ohne Bezug zum Fall.", "„Eine Willenserklärung ist …“"],
  ["Subsumtion", "Ordne die Fakten des Sachverhalts der Definition zu. Hier entstehen die meisten Punkte.", "„Hier hat A … Damit …“"],
  ["Ergebnis", "Halte das Zwischenergebnis im Indikativ fest und beantworte den Obersatz.", "„Somit liegt ein Angebot vor.“"],
];

const ERKLAERUNG: Record<string, string> = {
  urteilsstil: "Das Ergebnis steht vorne und wird danach begründet – an problematischen Stellen ein Fehler.",
  obersatz: "Es bleibt unklar, was geprüft wird, oder die Norm fehlt.",
  definition: "Das Merkmal wird subsumiert, ohne vorher abstrakt bestimmt zu sein.",
  subsumtion: "Der Sachverhalt wird nur behauptet statt unter die Definition gefasst.",
  ergebnis: "Die Prüfung endet ohne klares (Zwischen-)Ergebnis.",
  aufbau: "Falsche Reihenfolge, fehlende Anspruchsgrundlage oder vermischte Prüfungspunkte.",
  schwerpunkt: "Viel Text zu Unproblematischem, zu wenig zum eigentlichen Problem.",
  materiell: "Die Rechtslage ist inhaltlich falsch dargestellt.",
  sprache: "Unklare Sätze, Umgangssprache oder unpräzise Begriffe.",
};

export default function Leitfaden() {
  return (
    <>
      <header className="seitenkopf">
        <div className="eyebrow">Leitfaden</div>
        <h1>Der Gutachtenstil in vier Schritten</h1>
        <p className="lead">Daran misst die Korrektur jede Lösung – und daran kannst du dich beim Schreiben entlanghangeln.</p>
      </header>

      <ol className="leitfaden">
        {SCHRITTE.map(([t, d, b], i) => (
          <li key={t}>
            <span className="nummer">{i + 1}</span>
            <div>
              <h3>{t}</h3>
              <p>{d}</p>
              <p className="beispiel">{b}</p>
            </div>
          </li>
        ))}
      </ol>

      <section className="block">
        <h2 className="label">Schwerpunkte setzen</h2>
        <p className="fliesstext">
          Unproblematische Merkmale darfst du knapp im Feststellungsstil abhandeln („Ein Kaufvertrag liegt vor.“). Den ausführlichen
          Gutachtenstil brauchst du dort, wo der Sachverhalt ein echtes Problem enthält.
        </p>
      </section>

      <section className="block">
        <h2 className="label">Die Fehlerkategorien der Korrektur</h2>
        <dl className="kategorien">
          {FEHLERKATEGORIEN.map((k) => (
            <div key={k}>
              <dt>{KATEGORIE_LABEL[k]}</dt>
              <dd>{ERKLAERUNG[k]}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Link href="/faelle" className="primaer abstand">
        Jetzt üben
      </Link>
    </>
  );
}
