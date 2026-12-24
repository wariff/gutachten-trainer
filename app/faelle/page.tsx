import type { Metadata } from "next";
import { seiteMeta } from "@/lib/seite";
import { oeffentlicheFaelle } from "@/lib/faelle";
import { vorschau } from "@/lib/vorschau-faelle";
import { hatKonto } from "@/lib/sitzung";
import Bibliothek from "./Bibliothek";

export const metadata: Metadata = seiteMeta(
  "Jura-Übungsfälle im Gutachtenstil · Fallbibliothek",
  "Übungsfälle aus Zivilrecht, Strafrecht und Öffentlichem Recht: Fall lösen, Gutachten schreiben und eine zeilengenaue KI-Korrektur mit Punkteschätzung erhalten.",
  "/faelle"
);

// Dynamisch: Ohne Konto geht nur die Vorschau an den Browser.
export const dynamic = "force-dynamic";

export default async function Page() {
  const alle = oeffentlicheFaelle();
  if (await hatKonto()) return <Bibliothek faelle={alle} />;
  return <Bibliothek faelle={vorschau(alle)} gesamt={alle.length} />;
}
