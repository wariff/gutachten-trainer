"use client";

import { useEffect, useRef, useState } from "react";
import { euro, PUNKTE_PAKETE, PUNKTE_PREIS, type PaketKey } from "@/lib/plaene";

/** Punktestand und, wenn der Verkauf freigeschaltet ist, die Pakete. */
export default function PunkteKauf({ punkte, kauf }: { punkte: number; kauf: boolean }) {
  const [zustimmung, setZustimmung] = useState(false);
  const [laedt, setLaedt] = useState<PaketKey | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const box = useRef<HTMLElement>(null);
  // Der Abschnitt erscheint erst nach dem Laden, der Sprung über #punkte liefe sonst ins Leere.
  useEffect(() => {
    if (window.location.hash === "#punkte") box.current?.scrollIntoView({ block: "center" });
  }, []);

  async function kaufen(preis: PaketKey) {
    if (!zustimmung) return setFehler("Bitte bestätige zuerst den Hinweis zum Widerrufsrecht.");
    setLaedt(preis);
    setFehler(null);
    try {
      const r = await fetch("/api/stripe/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ preis, zustimmung }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.fehler);
      window.location.href = d.url;
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Fehler");
      setLaedt(null);
    }
  }

  return (
    <section className="einstellung punkte-box" id="punkte" ref={box}>
      <div>
        <strong>{punkte === 1 ? "1 Punkt" : `${punkte} Punkte`}</strong>
        <p className="hint">
          Punkte werden eingesetzt, sobald dein Kontingent aufgebraucht ist. Ein Training kostet {PUNKTE_PREIS.training} Punkt, eine Korrektur {PUNKTE_PREIS.auswertung}, zu einem eigenen Sachverhalt {PUNKTE_PREIS.auswertung! + PUNKTE_PREIS.eigen!}, eine Rep-Fallbesprechung {PUNKTE_PREIS.rep}. Sie verfallen nicht zum Monatswechsel.
        </p>
        {kauf && (
          <>
            <label className="check">
              <input type="checkbox" checked={zustimmung} onChange={(e) => setZustimmung(e.target.checked)} />
              <span>Die Punkte sollen sofort bereitstehen. Mir ist bekannt, dass mein Widerrufsrecht für eingesetzte Punkte erlischt.</span>
            </label>
            <div className="punkte-pakete">
              {(Object.keys(PUNKTE_PAKETE) as PaketKey[]).map((k) => (
                <button key={k} className="sekundaer" onClick={() => kaufen(k)} disabled={!!laedt}>
                  {laedt === k ? "Weiterleitung …" : `${PUNKTE_PAKETE[k].punkte} Punkte für ${euro(PUNKTE_PAKETE[k].betrag / 100)} kaufen`}
                </button>
              ))}
            </div>
          </>
        )}
        {fehler && <p className="fehler">{fehler}</p>}
      </div>
    </section>
  );
}
