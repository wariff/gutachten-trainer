import { beforeEach, describe, expect, it, vi } from "vitest";
import { setzeStore, store } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";

type Aufruf = { agent: string; system: string; systemDynamisch?: string; nutzer: string; werkzeuge?: { name: string; ausfuehren: (e: Record<string, string>) => Promise<string> }[] };
const aufrufe: Aufruf[] = [];
let entwuerfe: Record<string, unknown>[] = [];
let kritik: { ok: boolean; probleme: { art: string; beschreibung: string }[] }[] = [];

const GEHEIM = "die nachricht des a ist ein verbindliches angebot zum abschluss eines kaufvertrags über das fahrrad";

vi.mock("@/lib/agenten/laufen", () => ({
  agentLauf: vi.fn(async (o: Aufruf) => {
    aufrufe.push(o);
    if (o.agent.startsWith("experte:")) {
      return { pruefungspunkte: [
        { gliederung: "A.", titel: "Anspruch aus § 433 I 1 BGB", obersatz: "B könnte …", definition: null, subsumtion: GEHEIM, ergebnis: "Somit …", normen: [], schwerpunkt: "gering", konzepte: ["angebot_annahme"] },
        { gliederung: "I.", titel: "Angebot", obersatz: "…", definition: "…", subsumtion: "…", ergebnis: "…", normen: [], schwerpunkt: "hoch", konzepte: ["rechtsbindungswille"] },
      ], gesamtergebnis: "Anspruch besteht." };
    }
    if (o.agent === "kritik") return { freigabe: true, maengel: [] };
    if (o.agent === "kritik-rep") return kritik.shift() ?? { ok: true, probleme: [] };
    if (o.agent.startsWith("experte-frage:")) return { antwort: "Definition laut Expertin.", unsicher: false };
    if (o.agent === "repetitor") return entwuerfe.shift() ?? { bewertung: "frage", rueckmeldung: "Willkommen.", erklaerung: null, naechsteFrage: "Wer will was von wem woraus?", punktErledigt: false, konzept: null };
    throw new Error(o.agent);
  }),
}));

const { abschlussText, repStarten, repAntworten, repSitzungLesen, uebernommenePassage } = await import("@/lib/agenten/repetitor");
const { musterloesungFuerNutzer } = await import("@/lib/agenten/orchestrator");

const U = "44444444-4444-4444-8444-444444444444";
const zug = (z: Partial<Record<string, unknown>>) => ({ bewertung: "richtig", rueckmeldung: "Gut.", erklaerung: null, naechsteFrage: "Weiter?", punktErledigt: false, konzept: null, ...z });
const start = () => repStarten({ userId: U, caseId: "bgb-kaufvertrag-fahrrad", niveau: "examen", schluessel: "t" });

beforeEach(() => {
  aufrufe.length = 0;
  entwuerfe = [];
  kritik = [];
  setzeStore(speicherStore());
});

describe("Repetitor", () => {
  it("startet mit Plan aus der Musterlösung der Zivilrechts-Expertin, ohne Lösung preiszugeben", async () => {
    const s = await start();
    expect(aufrufe[0].agent).toBe("experte:zivilrecht");
    expect(s.punkte).toHaveLength(2);
    expect(s.punkte[0]).toMatchObject({ status: "aktiv", titel: null });
    expect(s.punkte[1]).toMatchObject({ status: "offen", titel: null, schwerpunkt: null });
    expect(s.verlauf).toHaveLength(1);
    expect(JSON.stringify(s)).not.toContain(GEHEIM);
  });

  it("Niveau steuert den Prompt; Kritik prüft jeden Zug", async () => {
    await start();
    const rep = aufrufe.find((a) => a.agent === "repetitor")!;
    expect(rep.systemDynamisch).toContain("Examen");
    expect(aufrufe.some((a) => a.agent === "kritik-rep")).toBe(true);
  });

  it("erledigter Punkt deckt den Titel auf und geht weiter; am Ende Lernermodell + Musterlösung frei", async () => {
    const s = await start();
    await expect(musterloesungFuerNutzer(U, "bgb-kaufvertrag-fahrrad")).rejects.toThrow();
    entwuerfe = [zug({ punktErledigt: true, konzept: "angebot_annahme" })];
    const s2 = await repAntworten({ userId: U, id: s.id, text: "B gegen A aus § 433 I 1 BGB", hilfe: false, schluessel: "t" });
    expect(s2.punkte[0]).toMatchObject({ status: "erledigt", titel: "A. Anspruch aus § 433 I 1 BGB" });
    expect(s2.aktuell).toBe(1);
    entwuerfe = [zug({ punktErledigt: true })];
    const s3 = await repAntworten({ userId: U, id: s.id, text: "Angebot liegt vor, weil …", hilfe: false, schluessel: "t" });
    expect(s3.abgeschlossen).toBe(true);
    expect((await store().lernerKonzepte(U)).find((k) => k.conceptId === "angebot_annahme")!.beherrschung).toBeGreaterThan(0.3);
    expect((await musterloesungFuerNutzer(U, "bgb-kaufvertrag-fahrrad")).inhalt.pruefungspunkte).toHaveLength(2);
    await expect(repAntworten({ userId: U, id: s.id, text: "noch was", hilfe: false, schluessel: "t" })).rejects.toThrow(/abgeschlossen/);
  });

  it("beanstandeter Entwurf wird überarbeitet (Selbstkorrektur)", async () => {
    const s = await start();
    entwuerfe = [zug({ rueckmeldung: "Zu viel verraten" }), zug({ rueckmeldung: "Besser" })];
    kritik = [{ ok: false, probleme: [{ art: "verraet_loesung", beschreibung: "nimmt Ergebnis vorweg" }] }];
    const s2 = await repAntworten({ userId: U, id: s.id, text: "Versuch", hilfe: false, schluessel: "t" });
    expect(s2.selbstkorrekturen).toBe(1);
    expect(s2.verlauf.at(-1)!.text).toContain("Besser");
    expect(aufrufe.filter((a) => a.agent === "repetitor").at(-1)!.systemDynamisch).toContain("BEANSTANDET");
  });

  it("Code-Check fängt wörtliche Übernahme aus der Musterlösung ab", async () => {
    expect(uebernommenePassage(`Tipp: ${GEHEIM}`, GEHEIM)).not.toBeNull();
    expect(uebernommenePassage("Denk an den Rechtsbindungswillen.", GEHEIM)).toBeNull();
    const s = await start();
    entwuerfe = [zug({ rueckmeldung: `Richtig, ${GEHEIM}.` }), zug({ rueckmeldung: "Fast – woran erkennst du den Bindungswillen?" })];
    const s2 = await repAntworten({ userId: U, id: s.id, text: "Versuch", hilfe: false, schluessel: "t" });
    expect(s2.verlauf.at(-1)!.text).not.toContain(GEHEIM);
    expect(s2.selbstkorrekturen).toBe(1);
  });

  it("Erklärung erst nach mehreren Versuchen/Hilfen", async () => {
    const s = await start();
    entwuerfe = [zug({ bewertung: "hilfe", erklaerung: "Volle Erklärung" }), zug({ bewertung: "hilfe", erklaerung: "Volle Erklärung" })];
    const s2 = await repAntworten({ userId: U, id: s.id, text: "", hilfe: true, schluessel: "t" });
    expect(s2.verlauf.at(-1)!.erklaerung).toBeNull();
    entwuerfe = [zug({ bewertung: "falsch" }), zug({ bewertung: "hilfe", erklaerung: "Jetzt erklärt." })];
    await repAntworten({ userId: U, id: s.id, text: "falsch", hilfe: false, schluessel: "t" });
    const s4 = await repAntworten({ userId: U, id: s.id, text: "", hilfe: true, schluessel: "t" });
    expect(s4.verlauf.at(-1)!.erklaerung).toBe("Jetzt erklärt.");
  });

  it("spricht natürlich: ohne Lob als Auftakt und ohne Gedankenstriche, auch wenn das Modell sie liefert", async () => {
    const s = await start();
    expect(aufrufe.find((a) => a.agent === "repetitor")!.system).toMatch(/DIDAKTIK:[\s\S]*SPRECHWEISE/);
    entwuerfe = [zug({ rueckmeldung: "Super Ansatz! Der Zugang fehlt noch – er steht im Sachverhalt.", naechsteFrage: "Fast – wann geht die Nachricht zu?" })];
    const s2 = await repAntworten({ userId: U, id: s.id, text: "Versuch", hilfe: false, schluessel: "t" });
    expect(s2.verlauf.at(-1)!.text).toBe("Der Zugang fehlt noch, er steht im Sachverhalt.\n\nFast. Wann geht die Nachricht zu?");
    expect(s2.verlauf.at(-1)!.bewertung).toBe("richtig");
  });

  it("nennt am Schluss die Punkte, an denen es gehakt hat, und schickt in den eigenen Versuch", () => {
    const p = (titel: string, versuche: number, hilfen: number) => ({ titel, versuche, hilfen, schwerpunkt: "hoch" as const, status: "erledigt" as const, konzepte: [] });
    expect(abschlussText([p("I. Angebot", 1, 0), p("II. Annahme", 2, 0)])).toContain("kaum Hilfe gebraucht");
    const t = abschlussText([p("I. Angebot", 3, 0), p("II. Annahme", 1, 0), p("III. Zugang", 2, 3), p("IV. Form", 1, 2)]);
    expect(t).toContain("„III. Zugang“ und „I. Angebot“");
    expect(t).not.toContain("IV. Form");
    expect(t).toContain("allein als Klausur");
    expect(t).not.toMatch(/[–—]/);
  });

  it("frage_experten fragt die zuständige Expertin; fremde Sitzungen sind gesperrt", async () => {
    const s = await start();
    const tool = aufrufe.find((a) => a.agent === "repetitor")!.werkzeuge!.find((w) => w.name === "frage_experten")!;
    expect(await tool.ausfuehren({ frage: "Definition Willenserklärung?" })).toContain("Expertin");
    expect(aufrufe.at(-1)!.agent).toBe("experte-frage:zivilrecht");
    await expect(repSitzungLesen("55555555-5555-4555-8555-555555555555", s.id)).rejects.toThrow(/nicht gefunden/);
  });
});
