import type { Metadata } from "next";
import { oeffentlicheFaelle } from "@/lib/faelle";
import Profil from "./Profil";

export const metadata: Metadata = { title: "Fehlerprofil · Gutachten-Trainer" };

export default function Page() {
  return <Profil faelle={oeffentlicheFaelle()} />;
}
