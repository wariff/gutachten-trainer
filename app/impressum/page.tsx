import type { Metadata } from "next";
import { seiteMeta } from "@/lib/seite";
import { BETREIBER as B } from "@/lib/betreiber";
import RechtsSeite from "../RechtsSeite";

export const metadata: Metadata = seiteMeta(
  "Impressum · Gutachten-Trainer",
  "Impressum und Anbieterkennzeichnung des Gutachten-Trainers.",
  "/impressum"
);

export default function Impressum() {
  return (
    <RechtsSeite titel="Impressum">
      <h2>Angaben gemäß § 5 DDG</h2>
      <p>
        {B.name}
        <br />
        {B.firma}
        <br />
        {B.anschrift.map((z) => (
          <span key={z}>
            {z}
            <br />
          </span>
        ))}
      </p>
      <h2>Kontakt</h2>
      <p>
        E-Mail: {B.email}
        {B.telefon && (
          <>
            <br />
            Telefon: {B.telefon}
          </>
        )}
      </p>
      {(B.kleinunternehmer || B.ustId) && (
        <>
          <h2>Umsatzsteuer</h2>
          <p>{B.kleinunternehmer ? "Gemäß § 19 UStG wird keine Umsatzsteuer berechnet (Kleinunternehmerregelung)." : `Umsatzsteuer-Identifikationsnummer: ${B.ustId}`}</p>
        </>
      )}
      <h2>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2>
      <p>{B.verantwortlichInhalt}</p>
      <h2>Verbraucherstreitbeilegung</h2>
      <p>Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>
      <h2>Hinweis</h2>
      <p>Der Gutachten-Trainer ist ein Lernwerkzeug. Inhalte und Auswertungen sind keine Rechtsberatung und keine verbindliche Bewertung von Prüfungsleistungen.</p>
    </RechtsSeite>
  );
}
