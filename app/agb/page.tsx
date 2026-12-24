import type { Metadata } from "next";
import { seiteMeta } from "@/lib/seite";
import { BETREIBER as B } from "@/lib/betreiber";
import { punkteAktiv } from "@/lib/punkte";
import { agb } from "@/lib/rechtstexte";
import RechtsAbschnitte from "../RechtsAbschnitte";
import RechtsSeite from "../RechtsSeite";

export const metadata: Metadata = seiteMeta("AGB · Gutachten-Trainer", "Allgemeine Geschäftsbedingungen des Gutachten-Trainers.", "/agb");

export default function Agb() {
  return (
    <RechtsSeite titel="Allgemeine Geschäftsbedingungen">
      <RechtsAbschnitte teile={agb(punkteAktiv())} />
      <p className="hint">Stand: {B.stand}</p>
    </RechtsSeite>
  );
}
