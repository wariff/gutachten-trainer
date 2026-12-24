import { randomUUID } from "node:crypto";
import { store } from "../db";
import { fallZugriff } from "../campus";
import type { Abgabe, DiagnoseDB, FallDB, Musterloesung } from "../db/typen";
import type { Fehlerkategorie, Korrektur, Randbemerkung } from "../korrektur";
import { nummeriere } from "../korrektur";
import { aktualisiere, empfehleFall } from "../lernermodell";
import { LLMFehler } from "../llm/client";
import { TUTOR_FRAGEN_JE_KORREKTUR } from "../plaene";
import { alsDaten, kuerzeAufWoerter, pruefeKeinGutachten } from "../llm/guard";
import { notenSpanne } from "../noten";
import { rechtsgebietVon } from "../wissen/bausteine";
import { findeFehler } from "../wissen/fehlerkatalog";
import { RASTER, type RasterId } from "../wissen/raster";
import { agentLauf } from "./laufen";
import { SYSTEM_DIAGNOSE, SYSTEM_DIAGNOSE_KRITIK, SYSTEM_KRITIKER, SYSTEM_TUTOR } from "./prompts";
import { alleTexte, befundText, natuerlichAlle, normenPruefen, normenSichern, normMaengelText, objektBereinigen, protokollieren } from "../qualitaet";
import { EXPERTEN, fachgebietVon, systemExperteLoesung } from "./experten";
import {
  DiagnoseKritikSchema, DiagnoseSchema, type DiagnoseAusgabe, type Fehlerursache, KritikerSchema, type KritikerMangel, LoeserSchema,
  type LoeserAusgabe, TutorSchema, type TutorAusgabe, URSACHE_LABEL,
} from "./schemas";
import { lernermodellLesen, lernermodellSchreiben, merksatzSuchen, normLookup, skizzeLesen, wissenSuchen } from "./werkzeuge";

/** Modelle laut Bauplan: Löser/Kritiker Opus, Diagnose/Tutor Sonnet. */
export const AGENT_MODELLE = {
  loeser: process.env.AGENT_MODEL_LOESER || "claude-opus-5-5",
  kritiker: process.env.AGENT_MODEL_KRITIKER || "claude-opus-5-5",
  diagnose: process.env.AGENT_MODEL_DIAGNOSE || "claude-sonnet-5-5",
  tutor: process.env.AGENT_MODEL_TUTOR || "claude-sonnet-5-5",
};
const MAX_KRITIKER_RUECKGABEN = 2;
/** Neue Überarbeitungsrunde nur, wenn seit Beginn höchstens so viel Zeit vergangen ist (Vercel-Limit 300 s). */
const NEUE_RUNDE_BIS_MS = Number(process.env.MUSTER_NEUE_RUNDE_BIS_MS || 110_000);

export const fallDaten = (f: FallDB) => `${alsDaten("sachverhalt", nummeriere(f.sachverhalt))}\n\n${alsDaten("fallfrage", f.fallfrage)}`;
export const musterloesungAlsText = (m: LoeserAusgabe) =>
  m.pruefungspunkte
    .map((p) => [`${p.gliederung} ${p.titel}`, p.obersatz, p.definition, p.subsumtion, p.ergebnis].filter(Boolean).join("\n"))
    .join("\n\n") + `\n\nErgebnis: ${m.gesamtergebnis}`;

/* ---------------- Ablauf 1: Musterlösung (Löser ↔ Kritiker), einmal pro Fall ---------------- */

const laufend = new Map<string, Promise<Musterloesung>>();

export async function musterloesungSichern(caseId: string, schluessel: string): Promise<Musterloesung> {
  const vorhanden = await store().musterloesung(caseId);
  if (vorhanden) return vorhanden;
  if (laufend.has(caseId)) return laufend.get(caseId)!;
  const p = erzeugeMusterloesung(caseId, schluessel).finally(() => laufend.delete(caseId));
  laufend.set(caseId, p);
  return p;
}

async function erzeugeMusterloesung(caseId: string, schluessel: string): Promise<Musterloesung> {
  const fall = await store().fall(caseId);
  if (!fall) throw new LLMFehler("Fall nicht gefunden.", 404);
  const skizze = await store().skizze(caseId);
  const skizzeText = skizze?.gliederung ?? "Keine geprüfte Lösungsskizze vorhanden – nach Fachwissen lösen, Unsicherheiten zurückhaltend formulieren.";

  const fachgebiet = fachgebietVon(fall);
  let loesung: LoeserAusgabe | null = null;
  let maengel: KritikerMangel[] = [];
  let freigabe = false;
  let runden = 0;
  const start = Date.now();

  for (let r = 0; r <= MAX_KRITIKER_RUECKGABEN; r++) {
    if (r > 0 && Date.now() - start > NEUE_RUNDE_BIS_MS) break; // keine Zeit mehr: als nicht freigegeben speichern
    loesung = await agentLauf({
      agent: `experte:${fachgebiet}`, schluessel, modell: AGENT_MODELLE.loeser, schema: LoeserSchema, effort: "high", maxTokens: 32000,
      system: systemExperteLoesung(fachgebiet),
      nutzer: fallDaten(fall) + (maengel.length
        ? `\n\nDer Kritiker hat deine vorige Fassung zurückgegeben. Behebe diese Mängel:\n${alsDaten("maengel", maengel.map((m) => `- [${m.art}] ${m.pruefpunkt}: ${m.beschreibung}`).join("\n"))}\n\nVorige Fassung:\n${alsDaten("musterloesung", musterloesungAlsText(loesung!))}`
        : ""),
      werkzeuge: [skizzeLesen(caseId), normLookup, wissenSuchen],
      maxRunden: 10,
    });
    const k = await agentLauf({
      agent: "kritik", schluessel, modell: AGENT_MODELLE.kritiker, schema: KritikerSchema, effort: "medium", maxTokens: 12000,
      system: SYSTEM_KRITIKER,
      nutzer: `${fallDaten(fall)}\n\n${alsDaten("skizze", skizzeText)}\n\n${alsDaten("musterloesung", musterloesungAlsText(loesung))}`,
      werkzeuge: [normLookup, wissenSuchen],
      maxRunden: 6,
    });
    runden = r + 1;
    // Normen-Check im Code: erfundene oder falsch zitierte Normen sind immer ein Mangel.
    const normMaengel: KritikerMangel[] = (await normenPruefen(musterloesungAlsText(loesung))).fehlerhaft.map((b) => ({ pruefpunkt: "Normzitat", art: "norm", beschreibung: befundText(b) }));
    maengel = [...normMaengel, ...k.maengel];
    if (maengel.length) {
      await protokollieren({ agent: `experte:${fachgebiet}`, pruefung: "kritiker", bezug: caseId, befunde: maengel, korrigiert: r < MAX_KRITIKER_RUECKGABEN, entfernt: false });
    }
    if (k.freigabe && !normMaengel.length) {
      freigabe = true;
      break;
    }
  }

  // Sicherheitsnetz: verbliebene falsche Normzitate nicht speichern.
  const rest = (await normenPruefen(musterloesungAlsText(loesung!))).fehlerhaft;
  if (rest.length) {
    loesung = objektBereinigen(loesung!, rest);
    await protokollieren({ agent: `experte:${fachgebiet}`, pruefung: "normen", bezug: caseId, befunde: rest.map(befundText), korrigiert: false, entfernt: true });
  }

  const m: Musterloesung = {
    caseId, inhalt: loesung!, kritikerFreigabe: freigabe, kritikerRunden: runden,
    kritikerMaengel: freigabe ? [] : maengel, version: 1, modell: `${AGENT_MODELLE.loeser} · ${EXPERTEN[fachgebiet].titel}`,
  };
  await store().musterloesungSpeichern(m);
  return m;
}

/* ---------------- Ablauf 2: Abgabe → Diagnose → Tutor → Lernermodell ---------------- */

export type AbgabeErgebnis = {
  abgabeId: string;
  korrektur: Korrektur;
  fehler: (DiagnoseAusgabe["fehler"][number] & { label: string })[];
  tutor: TutorAusgabe;
  musterloesungVerfuegbar: boolean;
  kritikerFreigabe: boolean;
  empfehlung: { id: string; titel: string } | null;
};

const TYP_ZU_KATEGORIE: Record<Fehlerursache, Fehlerkategorie> = {
  wissensluecke: "definition",
  problem_nicht_erkannt: "schwerpunkt",
  denkfehler_subsumtion: "subsumtion",
  aufbaufehler: "aufbau",
  formulierungsfehler: "sprache",
  schwerpunkt_verfehlt: "schwerpunkt",
};

export async function eigenenFallAnlegen(userId: string, sachverhalt: string, fallfrage: string): Promise<FallDB> {
  const f: FallDB = {
    id: `eigen-${randomUUID()}`, titel: "Eigener Sachverhalt", rechtsgebiet: rechtsgebietVon(`${sachverhalt} ${fallfrage}`),
    rechtsgebietDetail: "Eigener Fall", schwierigkeit: "fortgeschritten", sachverhalt, fallfrage, konzepte: [], ownerId: userId, isPublic: false,
  };
  return store().fallAnlegen(f);
}

export async function abgabeVerarbeiten(o: {
  userId: string; schluessel: string; caseId: string; gliederung: string; text: string; ocrQuelle?: string | null;
}): Promise<AbgabeErgebnis> {
  const s = store();
  await s.nutzerSichern(o.userId);
  const fall = await s.fall(o.caseId);
  if (!fall) throw new LLMFehler("Fall nicht gefunden.", 404);
  if (!(await fallZugriff(o.userId, fall))) throw new LLMFehler("Kein Zugriff auf diesen Fall.", 403);

  // Erst speichern: Musterlösung zu eigenen Sachverhalten entsteht nur NACH einer Abgabe.
  const abgabe = await s.abgabeSpeichern({ userId: o.userId, caseId: o.caseId, gliederung: o.gliederung, text: o.text, ocrQuelle: o.ocrQuelle ?? null });
  const muster = await musterloesungSichern(o.caseId, o.schluessel);

  const diagnose = await agentLauf({
    agent: "diagnose", schluessel: o.schluessel, modell: AGENT_MODELLE.diagnose, schema: DiagnoseSchema, effort: "medium",
    system: SYSTEM_DIAGNOSE,
    nutzer: `${fallDaten(fall)}\n\n${alsDaten("musterloesung", musterloesungAlsText(muster.inhalt))}\n\n${alsDaten("gliederung", o.gliederung)}\n\n${alsDaten("bearbeitung", nummeriere(o.text))}`,
    werkzeuge: [lernermodellLesen(o.userId)],
    maxRunden: 3,
  });
  const geprueft = await diagnoseZweitkorrektur({ schluessel: o.schluessel, fall, abgabe, muster, diagnose });
  return diagnoseAuswerten({ userId: o.userId, schluessel: o.schluessel, fall, abgabe, muster, ...natuerlichAlle(geprueft) });
}

/**
 * Zweitkorrektur: Ein Kritiker prüft jeden behaupteten Fehler gegen Bearbeitung, Musterlösung und Gesetz.
 * Unbelegte Fehler werden entfernt, vertretbare Abweichungen als solche markiert; falsche Normzitate
 * aus der Diagnose fließen als Hinweis in die Prüfung ein und werden am Ende herausgefiltert.
 */
async function diagnoseZweitkorrektur(o: {
  schluessel: string; fall: FallDB; abgabe: Abgabe; muster: Musterloesung; diagnose: DiagnoseAusgabe;
}): Promise<{ diagnose: DiagnoseAusgabe; vertretbar: DiagnoseAusgabe["fehler"]; uebersehen: string[] }> {
  const fehler = o.diagnose.fehler.slice(0, 12);
  const normen = await normenPruefen(alleTexte(o.diagnose));
  if (!fehler.length) return { diagnose: objektBereinigen(o.diagnose, normen.fehlerhaft), vertretbar: [], uebersehen: [] };
  const liste = fehler
    .map((f, i) => `${i + 1}. [${f.typ}, ${f.schwere}${f.zeile ? `, Zeile ${f.zeile}` : ""}${f.gliederungspunkt ? `, ${f.gliederungspunkt}` : ""}] ${f.ursache}`)
    .join("\n");
  let k: { pruefungen: { nr: number; urteil: "bestaetigt" | "vertretbar" | "unbelegt"; begruendung: string }[]; uebersehen: string[] };
  try {
    k = await agentLauf({
      agent: "kritik-diagnose", schluessel: o.schluessel, modell: AGENT_MODELLE.kritiker, schema: DiagnoseKritikSchema, effort: "medium", maxTokens: 8000,
      system: SYSTEM_DIAGNOSE_KRITIK,
      nutzer: `${fallDaten(o.fall)}\n\n${alsDaten("musterloesung", musterloesungAlsText(o.muster.inhalt))}\n\n${alsDaten("gliederung", o.abgabe.gliederung)}\n\n${alsDaten("bearbeitung", nummeriere(o.abgabe.text))}\n\n${alsDaten("fehler", liste)}${normen.fehlerhaft.length ? `\n\n${normMaengelText(normen.fehlerhaft)}` : ""}`,
      werkzeuge: [normLookup],
      maxRunden: 4,
    });
  } catch (err) {
    // Ohne Zweitkorrektur lieber nur gravierende, zeilengenaue Fehler zeigen als ungeprüft alles.
    console.error("Diagnose-Zweitkorrektur fehlgeschlagen:", err);
    const sicher = fehler.filter((f) => f.schwere === "gravierend" && f.zeile);
    return { diagnose: objektBereinigen({ ...o.diagnose, fehler: sicher }, normen.fehlerhaft), vertretbar: [], uebersehen: [] };
  }
  const urteil = new Map(k.pruefungen.map((p) => [p.nr, p]));
  const bestaetigt = fehler.filter((_, i) => (urteil.get(i + 1)?.urteil ?? "bestaetigt") === "bestaetigt");
  const vertretbar = fehler.filter((_, i) => urteil.get(i + 1)?.urteil === "vertretbar");
  const verworfen = k.pruefungen.filter((p) => p.urteil !== "bestaetigt");
  if (verworfen.length || normen.fehlerhaft.length || k.uebersehen.length) {
    await protokollieren({
      agent: "diagnose", pruefung: "diagnose_kritik", bezug: o.abgabe.id,
      befunde: { verworfen: verworfen.map((p) => ({ fehler: fehler[p.nr - 1]?.ursache ?? null, urteil: p.urteil, begruendung: p.begruendung })), normen: normen.fehlerhaft.map(befundText), uebersehen: k.uebersehen },
      korrigiert: verworfen.length > 0 || k.uebersehen.length > 0, entfernt: normen.fehlerhaft.length > 0,
    });
  }
  const uebersehen = (await normenSichern({ agent: "kritik-diagnose", bezug: o.abgabe.id, antwort: k.uebersehen.slice(0, 2).map((x) => kuerzeAufWoerter(x, 30)) })).filter(Boolean);
  return {
    diagnose: objektBereinigen({ ...o.diagnose, fehler: bestaetigt }, normen.fehlerhaft),
    vertretbar: objektBereinigen(vertretbar, normen.fehlerhaft),
    uebersehen,
  };
}

async function diagnoseAuswerten(o: {
  userId: string; schluessel: string; fall: FallDB; abgabe: Abgabe; diagnose: DiagnoseAusgabe; muster: Musterloesung;
  vertretbar?: DiagnoseAusgabe["fehler"]; uebersehen?: string[];
}): Promise<AbgabeErgebnis> {
  const s = store();
  const zeilen = o.abgabe.text.split("\n").length;
  const fehler = o.diagnose.fehler.slice(0, 12).map((f) => ({
    ...f,
    ursache: kuerzeAufWoerter(f.ursache, 40),
    zeile: f.zeile && f.zeile >= 1 && f.zeile <= zeilen ? f.zeile : null,
    fehlerId: findeFehler(f.fehlerId ?? undefined) ? f.fehlerId : null,
    label: URSACHE_LABEL[f.typ],
  }));

  // Punkte deterministisch im Code.
  const rohpunkte = {} as Korrektur["rohpunkte"];
  let summe = 0;
  for (const r of RASTER) {
    const e = o.diagnose.rohpunkte[r.id as RasterId];
    const p = Math.max(0, Math.min(r.max, Math.round(e?.punkte ?? 0)));
    rohpunkte[r.id] = { punkte: p, begruendung: kuerzeAufWoerter(e?.begruendung ?? "", 30) };
    summe += p;
  }
  const spanne = notenSpanne(summe);

  // Lernermodell aktualisieren (Code, nicht LLM).
  const alt = await s.lernerKonzepte(o.userId);
  const fallKonzepte = o.fall.konzepte.length ? o.fall.konzepte : [...new Set(o.muster.inhalt.pruefungspunkte.flatMap((p) => p.konzepte))];
  for (const k of aktualisiere(alt, fallKonzepte, fehler, o.diagnose.richtig)) await s.lernerKonzeptSetzen(o.userId, k);
  for (const f of fehler) await s.lernerMusterZaehlen(o.userId, f.typ);

  // Tutor sieht nur Diagnose + Lernermodell, nie die Musterlösung.
  const tutor = await tutorLauf({ userId: o.userId, schluessel: o.schluessel, fall: o.fall, fehler, staerken: o.diagnose.staerken, bezug: o.abgabe.id });

  const diagnoseDB: DiagnoseDB = {
    submissionId: o.abgabe.id, fehler, richtig: o.diagnose.richtig, rohpunkte, punkteSchaetzung: spanne.mitte,
    punkteMin: spanne.min, punkteMax: spanne.max, tutorFeedback: tutor, modell: AGENT_MODELLE.diagnose,
  };
  await s.diagnoseSpeichern(diagnoseDB);

  const randbemerkungen: Randbemerkung[] = fehler
    .filter((f) => f.zeile)
    .map((f) => ({
      zeile: f.zeile!, kategorie: TYP_ZU_KATEGORIE[f.typ], schwere: f.schwere, fehlerId: f.fehlerId,
      kommentar: `${f.label}: ${f.ursache}`, vertretbar: false, formulierungsgeruest: null,
    }));
  // Von der Zweitkorrektur als vertretbar eingestuft: als Hinweis zeigen, aber nicht als Fehler werten.
  for (const f of o.vertretbar ?? []) {
    if (f.zeile && f.zeile >= 1 && f.zeile <= zeilen) {
      randbemerkungen.push({ zeile: f.zeile, kategorie: TYP_ZU_KATEGORIE[f.typ], schwere: "gering", fehlerId: null, kommentar: `Vertretbar: ${kuerzeAufWoerter(f.ursache, 40)}`, vertretbar: true, formulierungsgeruest: null });
    }
  }
  const ohneZeile = [
    ...fehler.filter((f) => !f.zeile).map((f) => `${f.label}${f.gliederungspunkt ? ` (${f.gliederungspunkt})` : ""}: ${f.ursache}`),
    ...(o.uebersehen ?? []).map((u) => `Zweitkorrektur: ${u}`),
  ];

  const naechster = empfehleFall(await s.faelle(), await s.lernerKonzepte(o.userId), [o.fall.id]);
  return {
    abgabeId: o.abgabe.id,
    fehler,
    tutor,
    musterloesungVerfuegbar: !o.fall.ownerId,
    kritikerFreigabe: o.muster.kritikerFreigabe,
    empfehlung: naechster ? { id: naechster.id, titel: naechster.titel } : null,
    korrektur: {
      rohpunkte, rohpunkteSumme: summe, punkte: spanne.mitte, spanne: { min: spanne.min, max: spanne.max },
      votum: tutor.feedback, staerken: o.diagnose.staerken.slice(0, 3), randbemerkungen, uebersehen: ohneZeile.slice(0, 5),
      empfehlungen: tutor.merksaetze.slice(0, 3), erwartungshorizontUnsicher: !o.muster.kritikerFreigabe || !o.fall.konzepte.length,
      methodikModus: false,
    },
  };
}

async function tutorLauf(o: {
  userId: string; schluessel: string; fall: FallDB; fehler: AbgabeErgebnis["fehler"]; staerken: string[]; verlauf?: { rolle: "ich" | "tutor"; text: string }[]; nachricht?: string; bezug?: string;
}): Promise<TutorAusgabe> {
  const lernermodell = await lernermodellLesen(o.userId).ausfuehren({});
  const diagnoseText = [
    `Stärken: ${o.staerken.join("; ") || "keine genannt"}`,
    ...o.fehler.map((f) => `- [${f.label}, ${f.schwere}${f.konzept ? `, Konzept ${f.konzept}` : ""}${f.zeile ? `, Zeile ${f.zeile}` : ""}] ${f.ursache}`),
  ].join("\n");
  const lauf = (zusatz?: string) => agentLauf({
    agent: "tutor", schluessel: o.schluessel, modell: AGENT_MODELLE.tutor, schema: TutorSchema, effort: "low", maxTokens: 6000,
    system: SYSTEM_TUTOR,
    systemDynamisch: `${alsDaten("diagnose", diagnoseText)}\n\n${alsDaten("lernermodell", lernermodell)}${zusatz ? `\n\n${zusatz}` : ""}`,
    nutzer: `${fallDaten(o.fall)}${o.verlauf?.length ? `\n\n${alsDaten("verlauf", o.verlauf.map((v) => `${v.rolle}: ${v.text}`).join("\n"))}` : ""}${o.nachricht ? `\n\n${alsDaten("nachricht", o.nachricht)}` : "\n\nGib dein erstes Feedback zur Abgabe."}`,
    werkzeuge: [merksatzSuchen, lernermodellSchreiben(o.userId), normLookup, wissenSuchen],
    maxRunden: 3,
  });
  const t = natuerlichAlle(await normenSichern({ agent: "tutor", bezug: o.bezug ?? null, antwort: await lauf(), ueberarbeiten: (m) => lauf(`DEIN ENTWURF WURDE ZURÜCKGEGEBEN.\n${m}`) }));
  const sauber: TutorAusgabe = {
    feedback: kuerzeAufWoerter(t.feedback, 120),
    rueckfragen: t.rueckfragen.slice(0, 2).map((x) => kuerzeAufWoerter(x, 40)),
    hinweise: t.hinweise.filter((h) => h.stufe >= 1 && h.stufe <= 3).slice(0, 3).map((h) => ({ stufe: h.stufe, text: kuerzeAufWoerter(h.text, 45) })),
    merksaetze: t.merksaetze.slice(0, 3).map((x) => kuerzeAufWoerter(x, 30)),
    naechsterFokus: t.naechsterFokus,
  };
  pruefeKeinGutachten({ ...sauber, feedback: "" });
  return sauber;
}

/** Gespräch mit dem Tutor zu einer Abgabe. */
export async function tutorGespraech(o: {
  userId: string; schluessel: string; abgabeId: string; verlauf: { rolle: "ich" | "tutor"; text: string }[]; nachricht: string;
}) {
  const s = store();
  const abgabe = await s.abgabe(o.abgabeId);
  if (!abgabe || abgabe.userId !== o.userId) throw new LLMFehler("Abgabe nicht gefunden.", 404);
  const [fall, d] = await Promise.all([s.fall(abgabe.caseId), s.diagnose(abgabe.id)]);
  if (!fall || !d) throw new LLMFehler("Diagnose fehlt.", 404);
  const fehler = d.fehler.map((f) => ({ ...f, label: URSACHE_LABEL[f.typ] }));
  const zaehler = `tutor:${abgabe.id}`;
  const nr = await s.zaehlerErhoehen(zaehler, "gesamt", 1);
  if (nr > TUTOR_FRAGEN_JE_KORREKTUR) {
    await s.zaehlerErhoehen(zaehler, "gesamt", -1);
    throw new LLMFehler(`Deine ${TUTOR_FRAGEN_JE_KORREKTUR} Rückfragen zu dieser Korrektur sind aufgebraucht. Überarbeite deine Lösung und gib sie erneut ab, dann kannst du wieder fragen.`, 429);
  }
  try {
    const antwort = await tutorLauf({ userId: o.userId, schluessel: o.schluessel, fall, fehler, staerken: [], verlauf: o.verlauf.slice(-10), nachricht: o.nachricht, bezug: abgabe.id });
    return { ...antwort, restfragen: TUTOR_FRAGEN_JE_KORREKTUR - nr };
  } catch (e) {
    await s.zaehlerErhoehen(zaehler, "gesamt", -1);
    throw e;
  }
}

/** Musterlösung erst nach eigenem Versuch. */
export async function musterloesungFuerNutzer(userId: string, caseId: string) {
  const s = store();
  const fall = await s.fall(caseId);
  // Eigene Sachverhalte: Musterlösung bleibt intern (sonst Abschreibhilfe für Hausarbeiten).
  if (!fall || fall.ownerId) throw new LLMFehler("Musterlösungen gibt es nur für Fälle aus der Bibliothek.", 403);
  if (!(await fallZugriff(userId, fall))) throw new LLMFehler("Kein Zugriff auf diesen Fall.", 403);
  const abgaben = await s.abgaben(userId, caseId);
  if (!abgaben.length && !(await s.repAbgeschlossen(userId, caseId))) throw new LLMFehler("Die Musterlösung gibt es erst nach deiner eigenen Abgabe.", 403);
  const m = await s.musterloesung(caseId);
  if (!m) throw new LLMFehler("Musterlösung wird noch erstellt.", 409);
  return { inhalt: m.inhalt, kritikerFreigabe: m.kritikerFreigabe, redaktionell: m.modell === "Redaktion" };
}

export async function lernstand(userId: string) {
  const s = store();
  const [konzepte, muster, faelle] = await Promise.all([s.lernerKonzepte(userId), s.lernerMuster(userId), s.faelle()]);
  const e = empfehleFall(faelle, konzepte);
  return { konzepte, muster, empfehlung: e ? { id: e.id, titel: e.titel } : null };
}
