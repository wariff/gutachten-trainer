import Link from "next/link";
import type { OeffentlicherFall } from "@/lib/faelle";
import { gebiet, NIVEAU_LABEL, unterGebiet } from "@/lib/format";
import { KontoHinweis } from "./KontoHinweis";

/**
 * Seite eines Falls, der nicht zur Vorschau gehört: Titel und Fallfrage, aber kein Sachverhalt.
 * Muss eine Server-Komponente bleiben, sonst landet der ganze Fall im Quelltext.
 */
export default function FallGesperrt({ fall, weiter }: { fall: OeffentlicherFall; weiter: string }) {
  return (
    <>
      <header className="seitenkopf">
        <nav className="krumen" aria-label="Brotkrumen">
          <Link href="/faelle">Fallbibliothek</Link> <span>/</span> {fall.titel}
        </nav>
        <h1>{fall.titel}</h1>
        <ul className="meta">
          <li>{[gebiet(fall.rechtsgebiet), unterGebiet(fall.rechtsgebiet)].filter(Boolean).join(", ")}</li>
          {fall.schwierigkeit && <li>{NIVEAU_LABEL[fall.schwierigkeit]}</li>}
        </ul>
      </header>
      <h2 className="label">Fallfrage</h2>
      <p className="weiter-frage">{fall.fallfrage}</p>
      <KontoHinweis
        titel="Den Sachverhalt gibt es mit Konto"
        text="Mit einem kostenlosen Konto liest du alle Fälle und kannst sofort losschreiben. Zahlungsdaten brauchst du nicht."
        weiter={weiter}
      />
    </>
  );
}
