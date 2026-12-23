import * as z from "zod/v4";
import { RASTER } from "../wissen/raster";

export const PruefpunktSchema = z.object({
  gliederung: z.string(),
  titel: z.string(),
  obersatz: z.string(),
  definition: z.string().nullable(),
  subsumtion: z.string(),
  ergebnis: z.string(),
  normen: z.array(z.string()),
  schwerpunkt: z.enum(["hoch", "mittel", "gering"]),
  konzepte: z.array(z.string()),
});
export const LoeserSchema = z.object({ pruefungspunkte: z.array(PruefpunktSchema), gesamtergebnis: z.string() });
export type LoeserAusgabe = z.infer<typeof LoeserSchema>;

export const KritikerSchema = z.object({
  freigabe: z.boolean(),
  maengel: z.array(
    z.object({
      pruefpunkt: z.string(),
      art: z.enum(["fehlt", "falsch", "norm", "schwerpunkt", "stil", "aufbau"]),
      beschreibung: z.string(),
    })
  ),
});
export type KritikerAusgabe = z.infer<typeof KritikerSchema>;
export type KritikerMangel = KritikerAusgabe["maengel"][number];

export const FEHLERURSACHEN = [
  "wissensluecke",
  "problem_nicht_erkannt",
  "denkfehler_subsumtion",
  "aufbaufehler",
  "formulierungsfehler",
  "schwerpunkt_verfehlt",
] as const;
export type Fehlerursache = (typeof FEHLERURSACHEN)[number];
export const URSACHE_LABEL: Record<Fehlerursache, string> = {
  wissensluecke: "Wissenslücke",
  problem_nicht_erkannt: "Problem nicht erkannt",
  denkfehler_subsumtion: "Denkfehler in der Subsumtion",
  aufbaufehler: "Aufbaufehler",
  formulierungsfehler: "Formulierungsfehler",
  schwerpunkt_verfehlt: "Schwerpunkt verfehlt",
};

const rohpunkt = z.object({ punkte: z.number().int(), begruendung: z.string() });
export const DiagnoseSchema = z.object({
  fehler: z.array(
    z.object({
      typ: z.enum(FEHLERURSACHEN),
      ursache: z.string(),
      zeile: z.number().int().nullable(),
      gliederungspunkt: z.string().nullable(),
      schwere: z.enum(["gravierend", "mittel", "gering"]),
      konzept: z.string().nullable(),
      fehlerId: z.string().nullable(),
    })
  ),
  richtig: z.array(z.string()),
  staerken: z.array(z.string()),
  rohpunkte: z.object(Object.fromEntries(RASTER.map((r) => [r.id, rohpunkt])) as Record<(typeof RASTER)[number]["id"], typeof rohpunkt>),
});
export type DiagnoseAusgabe = z.infer<typeof DiagnoseSchema>;
export type DiagnoseFehler = DiagnoseAusgabe["fehler"][number];

export const TutorSchema = z.object({
  feedback: z.string(),
  rueckfragen: z.array(z.string()),
  hinweise: z.array(z.object({ stufe: z.number().int(), text: z.string() })),
  merksaetze: z.array(z.string()),
  naechsterFokus: z.string().nullable(),
});
export type TutorAusgabe = z.infer<typeof TutorSchema>;

/** Diagnose-Kritiker: prüft jeden behaupteten Fehler, bevor Studierende ihn sehen. */
export const DiagnoseKritikSchema = z.object({
  pruefungen: z.array(
    z.object({
      nr: z.number().int(),
      urteil: z.enum(["bestaetigt", "vertretbar", "unbelegt"]),
      begruendung: z.string(),
    })
  ),
  uebersehen: z.array(z.string()),
});
export type DiagnoseKritikAusgabe = z.infer<typeof DiagnoseKritikSchema>;
