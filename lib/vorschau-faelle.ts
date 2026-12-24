import { gebiet } from "./format";

/** Fälle je Rechtsgebiet, die ohne Konto zu sehen sind (zusammen sechs). */
const VORSCHAU_JE_GEBIET = 2;

/** Die Vorschau für Gäste: die ersten Fälle jedes Rechtsgebiets. */
export function vorschau<F extends { rechtsgebiet: string }>(faelle: F[]): F[] {
  const n: Record<string, number> = {};
  return faelle.filter((f) => (n[gebiet(f.rechtsgebiet)] = (n[gebiet(f.rechtsgebiet)] ?? 0) + 1) <= VORSCHAU_JE_GEBIET);
}
