"use client";

import { useEffect, useState } from "react";

const WORT = { auswertung: "Korrekturen", rep: "Besprechungen", training: "Trainings" } as const;

/** „Noch 3 von 12 Korrekturen in diesem Monat“: damit das Limit niemanden erst nach dem Schreiben überrascht. */
export default function Restanzeige({ art, stand }: { art: keyof typeof WORT; stand?: unknown }) {
  const [rest, setRest] = useState<{ rest: number; limit: number } | null>(null);
  useEffect(() => {
    fetch("/api/abo")
      .then((r) => r.json())
      .then((d: { angemeldet?: boolean; limits?: Record<string, number>; nutzung?: Record<string, number> }) => {
        const limit = d.limits?.[art];
        if (d.angemeldet && limit) setRest({ limit, rest: Math.max(0, limit - (d.nutzung?.[art] ?? 0)) });
      })
      .catch(() => {});
  }, [art, stand]);
  if (!rest) return null;
  return (
    <p className="hint restanzeige">
      {rest.rest === 0 ? "Keine" : `Noch ${rest.rest} von ${rest.limit}`} {WORT[art]} {rest.rest === 0 ? "mehr " : ""}in diesem Monat
    </p>
  );
}
