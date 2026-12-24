import { randomUUID } from "node:crypto";
import * as z from "zod/v4";
import { store } from "../db";
import type { FallDB, Musterloesung, RepNachricht, RepNiveau, RepPunkt, RepSitzung } from "../db/typen";
import { findeKonzept, KONZEPTE } from "../konzepte";
import { aktualisiere } from "../lernermodell";
import { LLMFehler } from "../llm/client";
import { REP_ANTWORTEN } from "../plaene";
import { alsDaten, kuerzeAufWoerter, pruefeKeinGutachten } from "../llm/guard";
import { fallZugriff } from "../campus";
import { DIDAKTIK, SPRECHWEISE } from "./didaktik";
import { EXPERTEN, fachgebietVon, systemExperteFrage, SYSTEM_KRITIK_LOESUNGEN, type Fachgebiet } from "./experten";
import { agentLauf, type Werkzeug } from "./laufen";
import { fallDaten, musterloesungAlsText, musterloesungSichern } from "./orchestrator";
import { GEMEINSAM } from "./prompts";
import { merksatzSuchen, normLookup, wissenSuchen } from "./werkzeuge";
import { alleTexte, befundText, natuerlichAlle, normenPruefen, objektBereinigen, protokollieren } from "../qualitaet";

export const REP_MODELLE = {
  repetitor: process.env.AGENT_MODEL_REPETITOR || "claude-sonnet-5-5",
  kritik: process.env.AGENT_MODEL_REP_KRITIK || "claude-sonnet-5-5",
  experteFrage: process.env.AGENT_MODEL_EXPERTE_FRAGE || "claude-sonnet-5-5",
};

/** Ab so vielen erfolglosen Versuchen bzw. Hilfen darf der aktuelle Punkt erklärt werden. */
export const ERKLAEREN_AB = 3;

export const NIVEAU: Record<RepNiveau, { label: string; zielgruppe: string; regeln: string }> = {
  grundlagen: {
    label: "Grundlagen",
    zielgruppe: "1.–4. Semester",
    regeln:
      "Erkläre Fachbegriffe beim ersten Auftreten in einem Satz. Geh in kleinen Schritten vor. Frag Definitionen ab und hilf beim Formulieren. Auch der Gutachtenstil ist Lernziel: Sprich Stilfehler freundlich an.",
  },
  fortgeschritten: {
    label: "Fortgeschritten",
    zielgruppe: "5.–7. Semester, Übungen und Schwerpunkt",
    regeln:
      "Setze Grundbegriffe und Standarddefinitionen voraus, frage aber nach, wenn sie fehlen. Lenke auf Probleme im Sachverhalt und auf sauberen Aufbau. Fordere Argumente statt bloßer Ergebnisse.",
  },
  examen: {
    label: "Examen",
    zielgruppe: "Examenskandidat:innen",
    regeln:
      "Erwarte Definitionen auswendig und präzise. Hake bei Schwerpunkten und Meinungsstreits nach und fordere Argumente mit Sachverhaltsbezug. Achte darauf, dass Unproblematisches knapp bleibt. Sei anspruchsvoll und fair wie in der mündlichen Prüfung.",
  },
};

export const RepZugSchema = z.object({
  bewertung: z.enum(["richtig", "teilweise", "falsch", "frage", "abschweifung", "hilfe"]),
  rueckmeldung: z.string(),
  erklaerung: z.string().nullable(),
  naechsteFrage: z.string(),
  punktErledigt: z.boolean(),
  konzept: z.string().nullable(),
});
export type RepZug = z.infer<typeof RepZugSchema>;

export const KritikZugSchema = z.object({
  ok: z.boolean(),
  probleme: z.array(
    z.object({
      art: z.enum(["verraet_loesung", "fachlich_falsch", "niveau_unpassend", "nicht_sokratisch", "norm_unbelegt", "unklar"]),
      beschreibung: z.string(),
    })
  ),
});

const ExpertenAntwortSchema = z.object({ antwort: z.string(), unsicher: z.boolean() });

/** Längste gemeinsame Wortfolge (ab n Wörtern) – erkennt wörtlich übernommene Musterlösungspassagen. */
export function uebernommenePassage(entwurf: string, quelle: string, n = 8): string | null {
  const w = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}§ ]/gu, " ").split(/\s+/).filter(Boolean);
  const q = w(quelle);
  const grams = new Set<string>();
  for (let i = 0; i + n <= q.length; i++) grams.add(q.slice(i, i + n).join(" "));
  const e = w(entwurf);
  for (let i = 0; i + n <= e.length; i++) {
    const g = e.slice(i, i + n).join(" ");
    if (grams.has(g)) return g;
  }
  return null;
}

const SYSTEM_REPETITOR = `${GEMEINSAM}

ROLLE: Repetitor:in. Du leitest seit über 20 Jahren Fallbesprechungen, vom ersten Semester bis zum Staatsexamen. Du bist geduldig, genau und wohlwollend streng, und bei dir verstehen Studierende den Stoff, statt ihn auswendig zu lernen.

So führst du die Fallbesprechung:
1. Pro Zug genau EINE klare Frage (naechsteFrage, höchstens 40 Wörter), in der die Antwort nicht schon steckt. Was die Studierenden selbst herausfinden können, sagst du ihnen nicht. Wechsle ab: Definition abrufen, Stelle im Sachverhalt finden, Gegenargument suchen, Obersatz formulieren lassen.
2. Geh auf die letzte Antwort ein (rueckmeldung, höchstens 70 Wörter): was stimmt, was fehlt, wo es hakt. Vertretbare Lösungswege sind richtig, auch wenn sie von der Musterlösung abweichen.
3. Die Musterlösung ist dein VERDECKTER Maßstab: Verrate Ergebnisse, Definitionen und Subsumtion des aktuellen Punkts nicht, bevor die Studierenden es selbst versucht haben. Übernimm nie Sätze aus der Musterlösung.
4. Hilfe stufenweise: erst Richtung (Merksatz, merksatz_suchen), dann Leitfrage zur Sachverhaltsstelle oder eine kleine Abwandlung, dann Hinweis auf Norm oder Prüfungspunkt. Erst wenn ein Punkt nach mehreren Versuchen nicht gelingt (die Daten sagen dir, ob Erklären erlaubt ist), erklärst du ihn knapp (erklaerung, höchstens 120 Wörter) und lässt ihn danach in eigenen Worten wiedergeben.
5. punktErledigt = true, wenn der aktuelle Prüfungspunkt im Kern sitzt (richtige Prüfung, tragfähige Begründung). Dann fasst die rueckmeldung den Punkt in einem Satz zusammen, und naechsteFrage leitet zum nächsten Punkt über, ohne dessen Lösung zu verraten.
6. Bei fachlicher Unsicherheit frag die Fach-Expert:in (frage_experten). Normen nur über norm_lookup oder aus der Musterlösung.
7. Schweift jemand ab, führ freundlich zum Fall zurück. Will jemand die komplette Lösung, sag kurz, warum der eigene Versuch mehr bringt, und biete eine Hilfe-Stufe an.
8. bewertung: richtig | teilweise | falsch (bei Lösungsversuchen) | frage (Studierende fragen etwas) | abschweifung | hilfe (Bitte um Hilfe). konzept: Konzept-ID des Punkts oder null.

${DIDAKTIK}

${SPRECHWEISE}`;

const SYSTEM_REP_KRITIK = `${SYSTEM_KRITIK_LOESUNGEN}

AUFGABE: Prüfe den ENTWURF des Repetitors für seinen nächsten Gesprächszug, bevor er die Studierenden erreicht. Melde nur echte Probleme:
- verraet_loesung: nimmt Ergebnis, Definition oder Subsumtion des aktuellen oder eines späteren Punkts vorweg, obwohl Erklären noch nicht erlaubt ist.
- fachlich_falsch: widerspricht der Musterlösung oder dem Gesetz (bei vertretbaren Abweichungen KEIN Fehler).
- niveau_unpassend: deutlich zu schwer oder zu leicht für das angegebene Niveau.
- nicht_sokratisch: mehrere Fragen auf einmal, keine klare Frage, eine Frage, die ihre Antwort schon enthält, oder Monolog statt Dialog.
- norm_unbelegt: Norm zitiert, die weder in der Musterlösung steht noch belegt ist.
- unklar: missverständlich formuliert.
ok = true, wenn keine Probleme. Beschreibungen höchstens 25 Wörter.`;

function expertenWerkzeug(fg: Fachgebiet, fall: FallDB, muster: Musterloesung, schluessel: string): Werkzeug {
  return {
    name: "frage_experten",
    beschreibung: `Fragt die ${EXPERTEN[fg].titel} (Jahrzehnte Lehr-, Richter- und Prüfungserfahrung) um fachlichen Rat zu diesem Fall. Für Definitionen, Prüfungsstandorte, Streitstände.`,
    eingabe: { frage: { type: "string", description: "Präzise Fachfrage, höchstens 40 Wörter" } },
    async ausfuehren(e) {
      const r = await agentLauf({
        agent: `experte-frage:${fg}`, schluessel, modell: REP_MODELLE.experteFrage, schema: ExpertenAntwortSchema, effort: "medium", maxTokens: 6000,
        system: systemExperteFrage(fg),
        systemDynamisch: `${fallDaten(fall)}\n\n${alsDaten("musterloesung", musterloesungAlsText(muster.inhalt))}`,
        nutzer: alsDaten("frage", e.frage.slice(0, 400)),
        werkzeuge: [normLookup, wissenSuchen],
        maxRunden: 3,
      });
      return `${kuerzeAufWoerter(r.antwort, 170)}${r.unsicher ? "\n(Hinweis der Expert:in: Punkt ist umstritten bzw. unsicher.)" : ""}`;
    },
  };
}

const gegeben = (r: RepSitzung) => r.verlauf.filter((v) => v.rolle === "ich").length;

/** Öffentliche Sicht: Titel künftiger Punkte bleiben verdeckt, Musterlösung nie. */
export function oeffentlich(r: RepSitzung) {
  return {
    id: r.id, caseId: r.caseId, niveau: r.niveau, aktuell: r.aktuell, abgeschlossen: r.abgeschlossen, selbstkorrekturen: r.selbstkorrekturen,
    punkte: r.punkte.map((p, i) => ({ nr: i + 1, status: p.status, schwerpunkt: p.status === "offen" ? null : p.schwerpunkt, titel: p.status === "erledigt" ? p.titel : null, versuche: p.versuche, hilfen: p.hilfen })),
    verlauf: r.verlauf,
    restAntworten: Math.max(0, REP_ANTWORTEN - gegeben(r)),
  };
}
export type RepSicht = ReturnType<typeof oeffentlich>;

async function lernstandKurz(userId: string) {
  const k = (await store().lernerKonzepte(userId)).filter((x) => x.beherrschung < 0.5).sort((a, b) => a.beherrschung - b.beherrschung).slice(0, 3);
  return k.length ? k.map((x) => `${findeKonzept(x.conceptId)?.name ?? x.conceptId} (${Math.round(x.beherrschung * 100)} %)`).join(", ") : "keine Auffälligkeiten";
}

function planText(r: RepSitzung) {
  return r.punkte.map((p, i) => `${i + 1}. [${p.status}${i === r.aktuell ? ", AKTUELL" : ""}] ${p.titel} (Schwerpunkt ${p.schwerpunkt}, Versuche ${p.versuche}, Hilfen ${p.hilfen})`).join("\n");
}

/** Ein Gesprächszug: Entwurf → Kritik (+ Code-Check) → ggf. Überarbeitung. */
async function zug(o: {
  r: RepSitzung; fall: FallDB; muster: Musterloesung; schluessel: string; anweisung: string; erklaerenErlaubt: boolean;
}): Promise<{ zug: RepZug; korrigiert: boolean }> {
  const fg = fachgebietVon(o.fall);
  const punkt = o.muster.inhalt.pruefungspunkte[o.r.aktuell];
  const punktText = punkt ? [`${punkt.gliederung} ${punkt.titel}`, punkt.obersatz, punkt.definition, punkt.subsumtion, punkt.ergebnis].filter(Boolean).join("\n") : "";
  const dynamisch = [
    `NIVEAU: ${NIVEAU[o.r.niveau].label} (${NIVEAU[o.r.niveau].zielgruppe}). ${NIVEAU[o.r.niveau].regeln}`,
    `BESPRECHUNGSPLAN:\n${planText(o.r)}`,
    `ERKLÄREN DES AKTUELLEN PUNKTS: ${o.erklaerenErlaubt ? "erlaubt (mehrere Versuche/Hilfen ohne Erfolg)" : "NOCH NICHT erlaubt"}`,
    `SCHWACHE KONZEPTE LAUT LERNERMODELL: ${await lernstandKurz(o.r.userId)}`,
    `ZUSTÄNDIGE FACH-EXPERT:IN: ${EXPERTEN[fg].titel}`,
  ].join("\n\n");
  const system = `${SYSTEM_REPETITOR}\n\n${fallDaten(o.fall)}\n\n${alsDaten("musterloesung", musterloesungAlsText(o.muster.inhalt))}`;
  const verlauf = o.r.verlauf.slice(-12).map((v) => `${v.rolle === "ich" ? "Studierende:r" : "Repetitor"}: ${v.text}`).join("\n");
  const nutzer = `${verlauf ? alsDaten("verlauf", verlauf) + "\n\n" : ""}${o.anweisung}`;
  const werkzeuge = [expertenWerkzeug(fg, o.fall, o.muster, o.schluessel), normLookup, merksatzSuchen];

  const entwurfErstellen = (zusatz?: string) =>
    agentLauf({
      agent: "repetitor", schluessel: o.schluessel, modell: REP_MODELLE.repetitor, schema: RepZugSchema, effort: "medium", maxTokens: 8000,
      system, systemDynamisch: zusatz ? `${dynamisch}\n\n${zusatz}` : dynamisch, nutzer, werkzeuge, maxRunden: 4,
    });

  let entwurf = await entwurfErstellen();
  const probleme: { art: string; beschreibung: string }[] = [];

  // Code-Check: wörtliche Übernahme aus der Musterlösung, solange Erklären nicht erlaubt ist.
  const passage = uebernommenePassage(`${entwurf.rueckmeldung} ${entwurf.erklaerung ?? ""} ${entwurf.naechsteFrage}`, musterloesungAlsText(o.muster.inhalt));
  if (passage && !o.erklaerenErlaubt) probleme.push({ art: "verraet_loesung", beschreibung: `Wörtlich aus der Musterlösung übernommen: „${passage}…“` });
  if (entwurf.erklaerung && !o.erklaerenErlaubt) probleme.push({ art: "verraet_loesung", beschreibung: "Erklärung des Punkts ist noch nicht erlaubt, erst Hilfe-Stufen nutzen." });

  const k = await agentLauf({
    agent: "kritik-rep", schluessel: o.schluessel, modell: REP_MODELLE.kritik, schema: KritikZugSchema, effort: "low", maxTokens: 4000,
    system: SYSTEM_REP_KRITIK,
    systemDynamisch: `${dynamisch}\n\nAKTUELLER PUNKT DER MUSTERLÖSUNG:\n${alsDaten("musterloesung", punktText)}`,
    nutzer: `${o.r.verlauf.length ? alsDaten("letzte_nachricht", o.r.verlauf[o.r.verlauf.length - 1].text) + "\n\n" : ""}${alsDaten("entwurf", JSON.stringify(entwurf))}`,
    maxRunden: 0,
  });
  probleme.push(...k.probleme);
  // Normen-Check im Code: erfundene oder falsch zitierte Normen.
  const normen = await normenPruefen(alleTexte(entwurf));
  probleme.push(...normen.fehlerhaft.map((b) => ({ art: "falsche_norm", beschreibung: befundText(b) })));
  if (probleme.length) await protokollieren({ agent: "repetitor", pruefung: "rep_kritik", bezug: o.r.id, befunde: probleme, korrigiert: true, entfernt: false });

  let korrigiert = false;
  if (probleme.length) {
    korrigiert = true;
    entwurf = await entwurfErstellen(`DEIN ERSTER ENTWURF WURDE VON DER KRITIK BEANSTANDET. Überarbeite ihn:\n${probleme.map((p) => `- [${p.art}] ${p.beschreibung}`).join("\n")}`);
    if (!o.erklaerenErlaubt) entwurf.erklaerung = null;
    // Sicherheitsnetz: Sätze mit weiterhin falschen Normzitaten entfernen.
    const rest = (await normenPruefen(alleTexte(entwurf))).fehlerhaft;
    if (rest.length) {
      entwurf = objektBereinigen(entwurf, rest);
      await protokollieren({ agent: "repetitor", pruefung: "normen", bezug: o.r.id, befunde: rest.map(befundText), korrigiert: false, entfernt: true });
    }
  }

  entwurf = natuerlichAlle(entwurf);
  const sauber: RepZug = {
    ...entwurf,
    rueckmeldung: kuerzeAufWoerter(entwurf.rueckmeldung, 90),
    erklaerung: entwurf.erklaerung ? kuerzeAufWoerter(entwurf.erklaerung, 140) : null,
    naechsteFrage: kuerzeAufWoerter(entwurf.naechsteFrage, 50),
    konzept: KONZEPTE.some((x) => x.id === entwurf.konzept) ? entwurf.konzept : null,
  };
  pruefeKeinGutachten({ r: sauber.rueckmeldung, f: sauber.naechsteFrage });
  if (!o.erklaerenErlaubt && uebernommenePassage(`${sauber.rueckmeldung} ${sauber.naechsteFrage}`, musterloesungAlsText(o.muster.inhalt))) {
    throw new LLMFehler("Antwort verworfen (zu nah an der Musterlösung). Bitte erneut senden.", 502);
  }
  return { zug: sauber, korrigiert };
}

const nachricht = (z: RepZug): RepNachricht => ({
  rolle: "repetitor",
  text: [z.rueckmeldung, z.naechsteFrage].filter(Boolean).join("\n\n"),
  erklaerung: z.erklaerung,
  bewertung: z.bewertung,
  zeit: new Date().toISOString(),
});

async function ladeFall(userId: string, caseId: string) {
  const fall = await store().fall(caseId);
  if (!fall || fall.ownerId) throw new LLMFehler("Fallbesprechungen gibt es für Fälle aus der Bibliothek und Kursfälle.", 404);
  if (!(await fallZugriff(userId, fall))) throw new LLMFehler("Kein Zugriff auf diesen Fall.", 403);
  return fall;
}

export async function repStarten(o: { userId: string; caseId: string; niveau: RepNiveau; schluessel: string }) {
  const fall = await ladeFall(o.userId, o.caseId);
  await store().nutzerSichern(o.userId);
  const muster = await musterloesungSichern(fall.id, o.schluessel);
  const punkte: RepPunkt[] = muster.inhalt.pruefungspunkte.map((p, i) => ({
    titel: `${p.gliederung} ${p.titel}`, schwerpunkt: p.schwerpunkt, status: i === 0 ? "aktiv" : "offen", versuche: 0, hilfen: 0, konzepte: p.konzepte,
  }));
  const jetzt = new Date().toISOString();
  const r: RepSitzung = { id: randomUUID(), userId: o.userId, caseId: fall.id, niveau: o.niveau, punkte, aktuell: 0, verlauf: [], abgeschlossen: false, selbstkorrekturen: 0, erstelltAm: jetzt, aktualisiertAm: jetzt };
  const { zug: z, korrigiert } = await zug({
    r, fall, muster, schluessel: o.schluessel, erklaerenErlaubt: false,
    anweisung: "Eröffne die Fallbesprechung mit einem kurzen Satz, wie du jemanden in der Sprechstunde begrüßt. Passt ein schwaches Konzept aus dem Lernermodell zum Fall, frag es zum Aufwärmen kurz ab. Sonst stell gleich die erste Frage zum ersten Prüfungspunkt (z. B. „Wer will was von wem woraus?“ oder „Welches Delikt prüfst du zuerst?“). bewertung = frage, punktErledigt = false.",
  });
  r.verlauf.push(nachricht({ ...z, punktErledigt: false }));
  if (korrigiert) r.selbstkorrekturen++;
  await store().repSitzungSpeichern(r);
  return oeffentlich(r);
}

export async function repSitzungLesen(userId: string, id: string) {
  const r = await store().repSitzung(id);
  if (!r || r.userId !== userId) throw new LLMFehler("Besprechung nicht gefunden.", 404);
  return r;
}

export async function repAntworten(o: { userId: string; id: string; text: string; hilfe: boolean; schluessel: string }) {
  const r = await repSitzungLesen(o.userId, o.id);
  if (r.abgeschlossen) throw new LLMFehler("Diese Besprechung ist abgeschlossen.", 409);
  const fall = await ladeFall(o.userId, r.caseId);
  const muster = await musterloesungSichern(fall.id, o.schluessel);
  const p = r.punkte[r.aktuell];

  const text = o.hilfe ? "Ich komme nicht weiter. Kannst du mir helfen?" : o.text.trim().slice(0, 2000);
  r.verlauf.push({ rolle: "ich", text, zeit: new Date().toISOString() });
  if (o.hilfe) p.hilfen++;
  const erklaerenErlaubt = p.versuche + p.hilfen >= ERKLAEREN_AB;

  const { zug: z, korrigiert } = await zug({
    r, fall, muster, schluessel: o.schluessel, erklaerenErlaubt,
    anweisung: o.hilfe
      ? `Die Studierenden bitten um Hilfe beim aktuellen Punkt (Hilfe Nr. ${p.hilfen}). Gib die nächste Hilfe-Stufe${erklaerenErlaubt ? " (Erklären ist jetzt erlaubt)" : ""}, dann eine Frage. bewertung = hilfe.`
      : `${alsDaten("antwort_studierende", text)}\n\nBewerte die Antwort zum aktuellen Punkt und führe die Besprechung weiter.`,
  });
  if (korrigiert) r.selbstkorrekturen++;
  if (["richtig", "teilweise", "falsch"].includes(z.bewertung)) p.versuche++;
  if (z.erklaerung) p.hilfen++;
  if (z.konzept && !p.konzepte.includes(z.konzept)) p.konzepte.push(z.konzept);

  if (z.punktErledigt) {
    p.status = "erledigt";
    if (r.aktuell < r.punkte.length - 1) {
      r.aktuell++;
      r.punkte[r.aktuell].status = "aktiv";
    } else {
      r.abgeschlossen = true;
      await lernmodellAktualisieren(r);
      z.naechsteFrage = abschlussText(r.punkte);
    }
  }
  if (!r.abgeschlossen && gegeben(r) >= REP_ANTWORTEN) {
    r.abgeschlossen = true;
    await lernmodellAktualisieren(r);
    z.naechsteFrage = limitText(r.punkte);
  }
  r.verlauf.push(nachricht(z));
  r.aktualisiertAm = new Date().toISOString();
  await store().repSitzungSpeichern(r);
  return oeffentlich(r);
}

/** Schlusswort ohne KI-Aufruf: benennt, wo es gehakt hat, und schickt in den eigenen Versuch (Abrufen mit Abstand). */
export function abschlussText(punkte: RepPunkt[]) {
  const last = (p: RepPunkt) => p.hilfen + Math.max(0, p.versuche - 1);
  const wackelig = punkte.filter((p) => last(p) >= 2).sort((a, b) => last(b) - last(a)).slice(0, 2).map((p) => `„${p.titel}“`);
  return [
    wackelig.length
      ? `Damit ist der Fall durch. Am längsten hing es bei ${wackelig.join(" und ")}. Erklär dir das noch einmal laut in eigenen Worten.`
      : "Damit ist der Fall durch, und du hast kaum Hilfe gebraucht.",
    "Schreib ihn jetzt einmal allein als Klausur, ohne hier nachzulesen. Wenn du bis morgen wartest, bleibt noch mehr hängen. Die Musterlösung nimmst du dir am besten erst danach vor.",
  ].join(" ");
}

/** Schlusswort, wenn die Antworten aufgebraucht sind, bevor alle Punkte besprochen wurden. */
export function limitText(punkte: RepPunkt[]) {
  const offen = punkte.filter((p) => p.status !== "erledigt").length;
  return `Das waren deine ${REP_ANTWORTEN} Antworten für diese Besprechung. ${offen === 1 ? "Ein Punkt ist" : `${offen} Punkte sind`} noch offen. Schreib den Fall jetzt als Klausur und nimm dir ${offen === 1 ? "diesen Punkt" : "diese Punkte"} besonders vor. Danach hilft dir der Vergleich mit der Musterlösung.`;
}

/** Abschluss: Punkte ohne Hilfe = richtig angewandt, mit vielen Hilfen = Übungsbedarf. */
async function lernmodellAktualisieren(r: RepSitzung) {
  const s = store();
  // Nicht besprochene Punkte (Antworten aufgebraucht) sagen nichts über den Lernstand aus.
  const besprochen = r.punkte.filter((p) => p.status === "erledigt" || p.versuche + p.hilfen > 0);
  const konzepte = [...new Set(besprochen.flatMap((p) => p.konzepte))].filter((k) => KONZEPTE.some((x) => x.id === k));
  const fehler = besprochen.flatMap((p) =>
    p.hilfen + Math.max(0, p.versuche - 1) >= 2 ? p.konzepte.map((k) => ({ konzept: k, schwere: (p.hilfen >= ERKLAEREN_AB ? "mittel" : "gering") as "mittel" | "gering" })) : []
  );
  const richtig = besprochen.filter((p) => p.status === "erledigt" && p.hilfen === 0 && p.versuche <= 2).flatMap((p) => p.konzepte);
  for (const k of aktualisiere(await s.lernerKonzepte(r.userId), konzepte, fehler, richtig)) await s.lernerKonzeptSetzen(r.userId, k);
}
