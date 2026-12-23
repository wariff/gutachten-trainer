import type { Metadata } from "next";
import { oeffentlicheFaelle } from "@/lib/faelle";
import Bibliothek from "./Bibliothek";

export const metadata: Metadata = { title: "Fallbibliothek · Gutachten-Trainer" };

export default function Page() {
  return <Bibliothek faelle={oeffentlicheFaelle()} />;
}
