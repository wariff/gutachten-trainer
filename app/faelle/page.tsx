import type { Metadata } from "next";
import { seiteMeta } from "@/lib/seite";
import { oeffentlicheFaelle } from "@/lib/faelle";
import Bibliothek from "./Bibliothek";

export const metadata: Metadata = seiteMeta(
  "Jura-Übungsfälle im Gutachtenstil · Fallbibliothek",
  "Übungsfälle aus Zivilrecht, Strafrecht und Öffentlichem Recht: Fall lösen, Gutachten schreiben und eine zeilengenaue KI-Korrektur mit Punkteschätzung erhalten.",
  "/faelle"
);

export default function Page() {
  return <Bibliothek faelle={oeffentlicheFaelle()} />;
}
