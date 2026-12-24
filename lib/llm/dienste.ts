import { FEHLERKATEGORIEN, type Korrektur, nummeriere, type Randbemerkung } from "../korrektur";
import { notenSpanne } from "../noten";
import { natuerlichAlle } from "../qualitaet/sprache";
import { findeFehler } from "../wissen/fehlerkatalog";
import { RASTER, type RasterId } from "../wissen/raster";
import { MODELLE, strukturiert } from "./client";
import type { FallKontext } from "./fall-kontext";
import { alsDaten, kuerzeAufWoerter, laengsterFliesstext, pruefeKeinGutachten, woerter } from "./guard";
import { systemStatisch } from "./prompts";
import { AnalyseSchema, AuswertungSchema, HinweisSchema, SchrittSchema, type Analyse } from "./schemas";

type Basis = { schluessel: string; modell?: string };

const fallDaten = (ctx: FallKontext) =>
  `${alsDaten("sachverhalt", nummeriere(ctx.sachverhalt))}\n\n${alsDaten("fallfrage", ctx.fallfrage || "(nicht angegeben – aus dem Sachverhalt ableiten)")}`;

/** Erwartungshorizont aus einer Analyse (nur serverseitig verwendet). */
export function erwartungshorizont(a: Analyse) {
  return a.schritte
    .map((s, i) => `${i + 1}. ${s.titel} [${s.schema}, Schwerpunkt ${s.schwerpunkt}]: ${s.erwarteteMerkmale.join("; ")}`)
    .join("\n");
}

const analyseCache = new Map<string, Analyse>();

export async function analysiere(ctx: FallKontext, o: Basis & { fokus?: string[]; hausarbeit?: boolean; cacheKey?: string }): Promise<Analyse> {
  if (o.cacheKey && analyseCache.has(o.cacheKey)) return analyseCache.get(o.cacheKey)!;
  const fokus = o.fokus?.length
    ? `\n\nNACHBEREITUNG: Erzeuge NUR Schritte (höchstens ${o.fokus.length}) für diese schwachen Abschnitte der früheren Bearbeitung:\n${o.fokus.map((f, i) => alsDaten(`abschnitt_${i + 1}`, f)).join("\n")}`
    : "";
  const a = await strukturiert({
    route: "analyse",
    schluessel: o.schluessel,
    modell: o.modell ?? MODELLE.deep,
    schema: AnalyseSchema,
    systemStatisch: systemStatisch("analyse", ctx.gebiet),
    systemDynamisch: ctx.loesungsskizze
      ? alsDaten("loesungsskizze", ctx.loesungsskizze) + "\nOrientiere die Schritte an dieser Skizze."
      : undefined,
    nutzer: fallDaten(ctx) + fokus + (o.hausarbeit ? "\n\nHinweis der nutzenden Person: Es handelt sich um eine laufende Hausarbeit." : ""),
    maxTokens: 8000,
    effort: "medium",
  });
  a.schritte = a.schritte.slice(0, o.fokus?.length ? Math.min(3, o.fokus.length) : 12);
  if (o.hausarbeit) a.istHausarbeit = true;
  pruefeKeinGutachten(a);
  if (o.cacheKey) analyseCache.set(o.cacheKey, a);
  return a;
}

export async function schrittFeedback(
  ctx: FallKontext,
  a: Analyse,
  idx: number,
  text: string,
  o: Basis
) {
  const s = a.schritte[idx];
  const methodik = a.istHausarbeit || a.istEchterRechtsfall;
  const fb = natuerlichAlle(await strukturiert({
    route: "schritt",
    schluessel: o.schluessel,
    modell: o.modell ?? MODELLE.fast,
    schema: SchrittSchema,
    systemStatisch: systemStatisch("schritt", ctx.gebiet),
    systemDynamisch: `${alsDaten("erwartungshorizont", `${s.titel}: ${s.erwarteteMerkmale.join("; ")}`)}${methodik ? "\nMETHODIK-MODUS: nur methodische Hinweise, keine inhaltlichen Lösungsschritte." : ""}`,
    nutzer: `${fallDaten(ctx)}\n\nAktueller Schritt ${idx + 1}/${a.schritte.length}.\n${alsDaten("schritt_text", text)}`,
    maxTokens: 4000,
    effort: "low",
  }));
  fb.fehlerIds = fb.fehlerIds.filter((id) => findeFehler(id));
  pruefeKeinGutachten(fb);
  return fb;
}

export async function hinweis(ctx: FallKontext, a: Analyse, idx: number, stufe: 2 | 3 | 4, text: string, o: Basis) {
  const s = a.schritte[idx];
  const h = natuerlichAlle(await strukturiert({
    route: "hinweis",
    schluessel: o.schluessel,
    modell: o.modell ?? MODELLE.fast,
    schema: HinweisSchema,
    systemStatisch: systemStatisch("hinweis", ctx.gebiet),
    systemDynamisch: alsDaten("erwartungshorizont", `${s.titel} [${s.schema}]: ${s.erwarteteMerkmale.join("; ")}; Sachverhaltszeilen: ${s.sachverhaltZeilen.join(", ")}`),
    nutzer: `${fallDaten(ctx)}\n\nGewünschte Hinweis-Stufe: ${stufe}. Schritt ${idx + 1}: ${s.titel}\n${alsDaten("schritt_text", text || "(noch nichts geschrieben)")}`,
    maxTokens: 3000,
    effort: "low",
  }));
  pruefeKeinGutachten(h);
  const zeilen = ctx.sachverhalt.split("\n").length;
  h.markiereZeilen = h.markiereZeilen.filter((z) => z >= 1 && z <= zeilen);
  return h;
}

export async function werteAus(
  ctx: FallKontext,
  loesung: string,
  o: Basis & { analyse?: Analyse | null; hausarbeit?: boolean }
): Promise<Korrektur> {
  let analyse = o.analyse ?? null;
  let unsicher = false;
  if (!ctx.loesungsskizze && !analyse) {
    analyse = await analysiere(ctx, { schluessel: o.schluessel, modell: MODELLE.fast, hausarbeit: o.hausarbeit });
    unsicher = true;
  } else if (!ctx.loesungsskizze) {
    unsicher = true;
  }
  const methodik = !!(o.hausarbeit || analyse?.istHausarbeit || analyse?.istEchterRechtsfall);

  const dynamisch = [
    ctx.loesungsskizze ? alsDaten("loesungsskizze", ctx.loesungsskizze) + "\n(Vertraulich, nur Bewertungsmaßstab – nicht wiedergeben. Vertretbare Abweichungen anerkennen.)" : "",
    !ctx.loesungsskizze && analyse ? alsDaten("erwartungshorizont", erwartungshorizont(analyse)) + "\n(Intern erstellt, unsicher – vertretbare Abweichungen großzügig anerkennen.)" : "",
    methodik ? "METHODIK-MODUS (laufende Hausarbeit oder echter Rechtsfall): nur methodische Rückmeldungen; uebersehen leer lassen; keine inhaltlichen Lösungsschritte." : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const roh = natuerlichAlle(await strukturiert({
    route: "auswertung",
    schluessel: o.schluessel,
    modell: o.modell ?? MODELLE.deep,
    schema: AuswertungSchema,
    systemStatisch: systemStatisch("auswertung", ctx.gebiet),
    systemDynamisch: dynamisch || undefined,
    nutzer: `${fallDaten(ctx)}\n\n${alsDaten("bearbeitung", nummeriere(loesung))}`,
    maxTokens: 16000,
    effort: "medium",
  }));

  // Rohpunkte klemmen, Summe und Note im Code berechnen.
  const rohpunkte = {} as Korrektur["rohpunkte"];
  let summe = 0;
  for (const r of RASTER) {
    const e = roh.rohpunkte[r.id as RasterId];
    const punkte = Math.max(0, Math.min(r.max, Math.round(e?.punkte ?? 0)));
    rohpunkte[r.id] = { punkte, begruendung: kuerzeAufWoerter(e?.begruendung ?? "", 30) };
    summe += punkte;
  }
  const spanne = notenSpanne(summe);

  const zeilen = loesung.split("\n").length;
  const kurz = (t: string | null, max: number) => (t && woerter(t).length <= max ? t.trim() : null);
  const randbemerkungen: Randbemerkung[] = roh.randbemerkungen
    .filter((r) => r.zeile >= 1 && r.zeile <= zeilen && laengsterFliesstext(r.kommentar) <= 45)
    .map((r) => {
      const lob = r.kategorie === "lob" || r.schwere === "positiv";
      return {
        zeile: r.zeile,
        kategorie: lob ? "lob" : (FEHLERKATEGORIEN as readonly string[]).includes(r.kategorie) ? r.kategorie : "sprache",
        schwere: lob ? "positiv" : r.schwere,
        fehlerId: findeFehler(r.fehlerId ?? undefined) ? r.fehlerId : null,
        kommentar: r.kommentar.trim(),
        vertretbar: r.vertretbar,
        formulierungsgeruest: kurz(r.formulierungsgeruest, 25),
      } as Randbemerkung;
    })
    .sort((a, b) => a.zeile - b.zeile)
    .slice(0, 12);

  const liste = (l: string[], n: number) => l.map((x) => kuerzeAufWoerter(x, 40)).filter(Boolean).slice(0, n);

  return {
    rohpunkte,
    rohpunkteSumme: summe,
    punkte: spanne.mitte,
    spanne: { min: spanne.min, max: spanne.max },
    votum: kuerzeAufWoerter(roh.votum, 120),
    staerken: liste(roh.staerken, 3),
    randbemerkungen,
    uebersehen: methodik ? [] : liste(roh.uebersehen, 5),
    empfehlungen: liste(roh.empfehlungen, 3),
    erwartungshorizontUnsicher: unsicher,
    methodikModus: methodik,
  };
}
