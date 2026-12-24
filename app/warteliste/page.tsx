import type { Metadata } from "next";
import { START_LANG } from "@/lib/start";
import { seiteMeta } from "@/lib/seite";
import Warteliste from "../Warteliste";

export const metadata: Metadata = seiteMeta(
  "Warteliste · Gutachten-Trainer",
  `Gutachten-Trainer startet am ${START_LANG}. Trag dich ein und übe einen Tag früher als alle anderen den Gutachtenstil.`,
  "/warteliste"
);

export default function Page() {
  return (
    <>
      <header className="seitenkopf">
        <h1>Sei beim Start dabei</h1>
        <p className="lead">Gutachten schreiben, zu jeder Zeile eine Rückmeldung bekommen und beim nächsten Mal selbst darauf kommen.</p>
      </header>
      <Warteliste />
    </>
  );
}
