"use client";

import { useEffect, useState } from "react";
import { PUNKTE_PREIS } from "@/lib/plaene";
import { tagText } from "@/lib/zeitraum";

const WORT = { auswertung: "Korrekturen", rep: "Besprechungen", training: "Trainings" } as const;
type Abo = { angemeldet?: boolean; plan?: string; limits?: Record<string, number>; nutzung?: Record<string, number>; deckel?: number; neustart?: string; punkte?: number };

/** „Noch 3 von 12 Korrekturen bis 14. Januar“: Limit und Einsatz von Punkten sind sichtbar, bevor jemand startet. */
export default function Restanzeige({ art, stand, eigen = false }: { art: keyof typeof WORT; stand?: unknown; eigen?: boolean }) {
  const [abo, setAbo] = useState<Abo | null>(null);
  useEffect(() => {
    fetch("/api/abo").then((r) => r.json()).then(setAbo).catch(() => {});
  }, [art, stand]);
  if (!abo?.angemeldet || !abo.limits?.[art]) return null;
  const gesperrt = (abo.deckel ?? 0) >= 100;
  const uebrig = (a: string) => (gesperrt ? 0 : Math.max(0, (abo.limits![a] ?? 0) - (abo.nutzung?.[a] ?? 0)));
  const rest = uebrig(art);
  const kosten = (rest ? 0 : PUNKTE_PREIS[art]!) + (eigen && !uebrig("eigen") ? PUNKTE_PREIS.eigen! : 0);
  const bis = abo.neustart ? `bis ${tagText(abo.neustart)}` : "in diesem Monat";
  const mitPunkten = kosten > 0 && abo.plan !== "free" && (abo.punkte ?? 0) >= kosten;
  return (
    <p className="hint restanzeige">
      {mitPunkten
        ? `Kostet ${kosten === 1 ? "1 Punkt" : `${kosten} Punkte`}, du hast ${abo.punkte}`
        : `${rest ? `Noch ${rest} von ${abo.limits[art]}` : "Keine"} ${WORT[art]} ${rest ? "" : "mehr "}${bis}`}
    </p>
  );
}
