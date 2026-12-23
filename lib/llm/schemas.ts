import * as z from "zod/v4";
import { FEHLERKATEGORIEN } from "../korrektur";
import { RASTER } from "../wissen/raster";

const rohpunkt = z.object({ punkte: z.number().int(), begruendung: z.string() });

export const AuswertungSchema = z.object({
  rohpunkte: z.object(Object.fromEntries(RASTER.map((r) => [r.id, rohpunkt])) as Record<(typeof RASTER)[number]["id"], typeof rohpunkt>),
  votum: z.string(),
  staerken: z.array(z.string()),
  randbemerkungen: z.array(
    z.object({
      zeile: z.number().int(),
      kategorie: z.enum([...FEHLERKATEGORIEN, "lob"]),
      schwere: z.enum(["gravierend", "mittel", "gering", "positiv"]),
      fehlerId: z.string().nullable(),
      kommentar: z.string(),
      vertretbar: z.boolean(),
      formulierungsgeruest: z.string().nullable(),
    })
  ),
  uebersehen: z.array(z.string()),
  empfehlungen: z.array(z.string()),
});
export type AuswertungRoh = z.infer<typeof AuswertungSchema>;

export const AnalyseSchema = z.object({
  fallfrage: z.string(),
  rechtsgebiet: z.enum(["zivil", "straf", "oeffentlich"]),
  beteiligte: z.array(z.object({ kuerzel: z.string(), rolle: z.string() })),
  schritte: z.array(
    z.object({
      titel: z.string(),
      schema: z.string(),
      schwerpunkt: z.enum(["hoch", "mittel", "gering"]),
      sachverhaltZeilen: z.array(z.number().int()),
      erwarteteMerkmale: z.array(z.string()),
    })
  ),
  istHausarbeit: z.boolean(),
  istEchterRechtsfall: z.boolean(),
});
export type Analyse = z.infer<typeof AnalyseSchema>;

export const SchrittSchema = z.object({
  lob: z.string(),
  hauptmangel: z.string(),
  fehlerIds: z.array(z.string()),
  weiter: z.boolean(),
});
export type SchrittFeedback = z.infer<typeof SchrittSchema>;

export const HinweisSchema = z.object({
  text: z.string(),
  markiereZeilen: z.array(z.number().int()),
});
export type Hinweis = z.infer<typeof HinweisSchema>;
