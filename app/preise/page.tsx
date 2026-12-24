import type { Metadata } from "next";
import { seiteMeta } from "@/lib/seite";
import { punkteAktiv } from "@/lib/punkte";
import Preise from "./Preise";

export const metadata: Metadata = seiteMeta(
  "Preise: Gutachtenstil-Training ab 0 € · Gutachten-Trainer",
  "Kostenlos starten oder mit Plus und Examen vollständige KI-Korrekturen, Musterlösungen, Rep-Fallbesprechungen und Handschrift-Erkennung freischalten.",
  "/preise"
);

export default function Page() {
  return <Preise punkte={punkteAktiv()} />;
}
