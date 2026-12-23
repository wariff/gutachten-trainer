import { FAELLE, fallMeta } from "../faelle";
import { rechtsgebietVon } from "../wissen/bausteine";
import type { FallDB, Skizze } from "./typen";

/** Die Fallbibliothek im Code ist die Quelle; Supabase wird daraus befüllt (npm run seed:sql). */
export function bibliotheksFall(id: string): FallDB | null {
  const f = FAELLE.find((x) => x.id === id);
  if (!f) return null;
  const m = fallMeta(id);
  return {
    id: f.id,
    titel: f.titel,
    rechtsgebiet: rechtsgebietVon(f.rechtsgebiet),
    rechtsgebietDetail: f.rechtsgebiet,
    schwierigkeit: m.schwierigkeit,
    sachverhalt: f.sachverhalt,
    fallfrage: f.fallfrage,
    konzepte: m.konzepte,
    ownerId: null,
    isPublic: true,
  };
}

export function bibliotheksSkizze(id: string): Skizze | null {
  const f = FAELLE.find((x) => x.id === id);
  if (!f) return null;
  const m = fallMeta(id);
  return { caseId: id, gliederung: f.loesungsskizze, schwerpunkte: [], geprueftVon: m.geprueftVon, geprueftAm: null };
}

export const bibliothek = () => FAELLE.map((f) => bibliotheksFall(f.id)!);
