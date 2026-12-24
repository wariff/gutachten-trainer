import type { Metadata } from "next";
import { seiteMeta } from "@/lib/seite";
import Erklaerung from "../Erklaerung";
import RechtsSeite from "../RechtsSeite";

export const metadata: Metadata = seiteMeta("Vertrag kündigen · Gutachten-Trainer", "Abo beim Gutachten-Trainer online kündigen, auch ohne Anmeldung.", "/kuendigen");

export default function Kuendigen() {
  return (
    <RechtsSeite titel="Vertrag kündigen">
      <Erklaerung art="kuendigung" />
    </RechtsSeite>
  );
}
