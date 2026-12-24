import Link from "next/link";
import type { FallKarte } from "@/lib/faelle";
import { gebiet, NIVEAU_LABEL, unterGebiet } from "@/lib/format";
import Icon from "./Icon";

/** Ein Fall als Zeile: Zustand, Titel, Teilgebiet, Niveau und Stand (Startseite und Fallbibliothek). */
export default function FallZeile({
  fall: f,
  text,
  bestwert = null,
  entwurf = false,
  mitGebiet = false,
  href = `/training/${f.id}`,
  stand,
}: {
  fall: FallKarte;
  text: string;
  bestwert?: number | null;
  entwurf?: boolean;
  /** Rechtsgebiet vor dem Teilgebiet nennen (Listen über mehrere Gebiete). */
  mitGebiet?: boolean;
  href?: string;
  stand?: string;
}) {
  const teil = unterGebiet(f.rechtsgebiet) || gebiet(f.rechtsgebiet);
  return (
    <li>
      <Link href={href} className="fallzeile">
        <span
          className={`punkt ${bestwert !== null ? "gut" : entwurf ? "entwurf" : ""}`}
          aria-hidden
        />
        <span className="fz-titel">
          <strong>{f.titel}</strong>
          <span className="fz-text">{text}</span>
        </span>
        <span className="fz-gebiet">
          {mitGebiet && teil !== gebiet(f.rechtsgebiet)
            ? `${gebiet(f.rechtsgebiet)}, ${teil}`
            : teil}
        </span>
        <span className="fz-stufe">
          {f.schwierigkeit && NIVEAU_LABEL[f.schwierigkeit]}
        </span>
        <span className={`fz-stand ${bestwert !== null ? "fertig" : ""}`}>
          {stand ??
            (bestwert !== null ? (
              `${bestwert} P.`
            ) : entwurf ? (
              "Entwurf"
            ) : (
              <span className="nur-vorlesen">Offen</span>
            ))}
        </span>
        <Icon name="pfeil" />
      </Link>
    </li>
  );
}
