import Link from "next/link";

const MODI = [
  { id: "rep", label: "Repetitor" },
  { id: "training", label: "Geführt" },
  { id: "fall", label: "Klausur" },
] as const;

/** Umschalter zwischen den drei Übungsarten; rechts daneben Platz für eine Aktion wie „Neu starten“. */
export default function ModusWahl({
  fallId,
  aktiv,
  mitRep = true,
  children,
}: {
  fallId: string;
  aktiv: (typeof MODI)[number]["id"];
  /** Eigene Sachverhalte haben keine geprüfte Skizze und deshalb keine Besprechung. */
  mitRep?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <nav className="modus-zeile" aria-label="Übungsart">
      {MODI.filter((m) => mitRep || m.id !== "rep").map((m) =>
        m.id === aktiv ? (
          <span key={m.id} className="modus-pille an" aria-current="page">
            {m.label}
          </span>
        ) : (
          <Link key={m.id} className="modus-pille" href={`/${m.id}/${fallId}`}>
            {m.label}
          </Link>
        ),
      )}
      {children}
    </nav>
  );
}
