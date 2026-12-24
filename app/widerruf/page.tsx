import type { Metadata } from "next";
import { seiteMeta } from "@/lib/seite";
import { WIDERRUFSBELEHRUNG, WIDERRUFSFORMULAR } from "@/lib/rechtstexte";
import Erklaerung from "../Erklaerung";
import RechtsAbschnitte from "../RechtsAbschnitte";
import RechtsSeite from "../RechtsSeite";

export const metadata: Metadata = seiteMeta("Vertrag widerrufen · Gutachten-Trainer", "Widerrufsbelehrung, Muster-Formular und Online-Widerruf für Verträge mit dem Gutachten-Trainer.", "/widerruf");

export default function Widerruf() {
  return (
    <RechtsSeite titel="Vertrag widerrufen">
      <Erklaerung art="widerruf" />
      <h2 className="gross">Widerrufsbelehrung</h2>
      <RechtsAbschnitte teile={WIDERRUFSBELEHRUNG} />
      <h2>Muster-Widerrufsformular</h2>
      <div className="formular">{WIDERRUFSFORMULAR.map((z) => <p key={z}>{z}</p>)}</div>
    </RechtsSeite>
  );
}
