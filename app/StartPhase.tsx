"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { phaseAm, START, type Phase } from "@/lib/start";

const Kontext = createContext<Phase>("offen");
export const usePhase = () => useContext(Kontext);

/** Die Seiten sind vorab gebaut. Der Browser prüft deshalb nach, ob seitdem Früh- oder Startzeit erreicht wurde. */
export function StartPhase({ gebaut, children }: { gebaut: Phase; children: React.ReactNode }) {
  const [phase, setPhase] = useState(gebaut);
  useEffect(() => {
    if (gebaut === "offen") return;
    const pruefen = () => setPhase(phaseAm(Date.now()));
    pruefen();
    const t = setInterval(pruefen, 60_000);
    return () => clearInterval(t);
  }, [gebaut]);
  return <Kontext.Provider value={phase}>{children}</Kontext.Provider>;
}

/** Ganze Tage bis zum Start, erst im Browser (vorab gebaute Seiten hätten den Stand vom Bautag). */
export function useTageBisStart() {
  const [tage, setTage] = useState<number | null>(null);
  useEffect(() => setTage(Math.ceil((START - Date.now()) / 864e5)), []);
  return tage;
}
