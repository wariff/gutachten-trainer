import { beforeEach, describe, expect, it, vi } from "vitest";
import { setzeStore } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";
import { RASTER } from "@/lib/wissen/raster";

type Aufruf = { agent: string; system: string; systemDynamisch?: string; nutzer: string };
const aufrufe: Aufruf[] = [];
let kritikerFreigaben: boolean[] = [];

const MUSTER_GEHEIM = "GEHEIMER-MUSTERLÖSUNGSTEXT";

vi.mock("@/lib/agenten/laufen", () => ({
  agentLauf: vi.fn(async (o: Aufruf) => {
    aufrufe.push({ agent: o.agent, system: o.system, systemDynamisch: o.systemDynamisch, nutzer: o.nutzer });
    switch (o.agent.startsWith("experte:") ? "experte" : o.agent) {
      case "experte":
        return { pruefungspunkte: [{ gliederung: "A.", titel: "Anspruch", obersatz: "B könnte …", definition: null, subsumtion: MUSTER_GEHEIM, ergebnis: "Somit …", normen: ["§ 433 I 1 BGB"], schwerpunkt: "hoch", konzepte: ["angebot_annahme"] }], gesamtergebnis: "Anspruch besteht." };
      case "kritik": {
        const f = kritikerFreigaben.shift() ?? true;
        return { freigabe: f, maengel: f ? [] : [{ pruefpunkt: "A.", art: "fehlt", beschreibung: "Zugang fehlt." }] };
      }
      case "diagnose":
        return {
          fehler: [
            { typ: "wissensluecke", ursache: "Definition der Willenserklärung fehlt.", zeile: 2, gliederungspunkt: "A.I.", schwere: "gravierend", konzept: "willenserklaerung", fehlerId: "definition_fehlt" },
            { typ: "problem_nicht_erkannt", ursache: "Bindung an das Angebot nicht gesehen.", zeile: null, gliederungspunkt: "A.II.", schwere: "mittel", konzept: "angebot_annahme", fehlerId: null },
          ],
          richtig: ["gutachtenstil"],
          staerken: ["Klarer Obersatz"],
          rohpunkte: Object.fromEntries(RASTER.map((r) => [r.id, { punkte: Math.round(r.max * 0.6), begruendung: "ok" }])),
        };
      case "tutor":
        return { feedback: "Gut gemacht, aber …", rueckfragen: ["Was ist eine Willenserklärung?"], hinweise: [{ stufe: 1, text: "Merksatz" }, { stufe: 4, text: "zu viel" }], merksaetze: ["O-D-S-E"], naechsterFokus: "willenserklaerung" };
    }
    throw new Error("unbekannt");
  }),
}));

const { abgabeVerarbeiten, musterloesungFuerNutzer, musterloesungSichern, tutorGespraech, lernstand } = await import("@/lib/agenten/orchestrator");

const NUTZER = "11111111-1111-4111-8111-111111111111";
const ABGABE = { userId: NUTZER, schluessel: "t", caseId: "bgb-kaufvertrag-fahrrad", gliederung: "A. Anspruch aus § 433 I 1 BGB\nI. Angebot\nII. Annahme", text: "Zeile 1\nZeile 2\nZeile 3" };

beforeEach(() => {
  aufrufe.length = 0;
  kritikerFreigaben = [];
  setzeStore(speicherStore());
});

describe("Orchestrator", () => {
  it("Musterlösung erst nach eigener Abgabe", async () => {
    await expect(musterloesungFuerNutzer(NUTZER, "bgb-kaufvertrag-fahrrad")).rejects.toThrow(/erst nach deiner eigenen Abgabe/);
    await abgabeVerarbeiten(ABGABE);
    const m = await musterloesungFuerNutzer(NUTZER, "bgb-kaufvertrag-fahrrad");
    expect(m.inhalt.pruefungspunkte[0].subsumtion).toBe(MUSTER_GEHEIM);
  });

  it("Musterlösung wird pro Fall nur einmal erzeugt (Cache)", async () => {
    await abgabeVerarbeiten(ABGABE);
    await abgabeVerarbeiten(ABGABE);
    expect(aufrufe.filter((a) => a.agent.startsWith("experte:"))).toHaveLength(1);
    expect(aufrufe.filter((a) => a.agent === "diagnose")).toHaveLength(2);
  });

  it("Fälle landen bei der passenden Fach-Expert:in", async () => {
    await musterloesungSichern("bgb-kaufvertrag-fahrrad", "t");
    await musterloesungSichern("stgb-diebstahl-handy", "t");
    await musterloesungSichern("oer-versammlung", "t");
    await musterloesungSichern("oer-verwaltungsakt-gaststaette", "t");
    const experten = aufrufe.filter((a) => a.agent.startsWith("experte:")).map((a) => a.agent);
    expect(experten).toEqual(["experte:zivilrecht", "experte:strafrecht", "experte:staatsrecht", "experte:verwaltungsrecht"]);
    expect(aufrufe.find((a) => a.agent === "experte:strafrecht")!.system).toContain("Strafkammer");
  });

  it("Kritiker gibt höchstens 2-mal zurück", async () => {
    kritikerFreigaben = [false, false, false, false];
    const m = await musterloesungSichern("stgb-diebstahl-handy", "t");
    expect(aufrufe.filter((a) => a.agent.startsWith("experte:"))).toHaveLength(3);
    expect(m.kritikerFreigabe).toBe(false);
    expect(m.kritikerMaengel.length).toBeGreaterThan(0);
    expect(aufrufe[2].nutzer).toContain("Zugang fehlt."); // 2. Löser-Runde bekommt die Mängel
  });

  it("Tutor sieht nie die Musterlösung", async () => {
    const r = await abgabeVerarbeiten(ABGABE);
    await tutorGespraech({ userId: NUTZER, schluessel: "t", abgabeId: r.abgabeId, verlauf: [], nachricht: "Was fehlt mir?" });
    const tutor = aufrufe.filter((a) => a.agent === "tutor");
    expect(tutor).toHaveLength(2);
    for (const t of tutor) expect(`${t.system}${t.systemDynamisch}${t.nutzer}`).not.toContain(MUSTER_GEHEIM);
    expect(aufrufe.find((a) => a.agent === "diagnose")!.nutzer).toContain(MUSTER_GEHEIM);
  });

  it("Punkte im Code, Hinweis-Stufen ≤ 3, Fehler ohne Zeile als Übersehenes", async () => {
    const r = await abgabeVerarbeiten(ABGABE);
    expect(r.korrektur.rohpunkteSumme).toBe(RASTER.reduce((s, x) => s + Math.round(x.max * 0.6), 0));
    expect(r.korrektur.spanne.max - r.korrektur.spanne.min).toBeLessThanOrEqual(2);
    expect(r.tutor.hinweise.every((h) => h.stufe <= 3)).toBe(true);
    expect(r.korrektur.randbemerkungen).toHaveLength(1);
    expect(r.korrektur.uebersehen[0]).toContain("Problem nicht erkannt");
  });

  it("aktualisiert das Lernermodell", async () => {
    await abgabeVerarbeiten(ABGABE);
    const l = await lernstand(NUTZER);
    const b = Object.fromEntries(l.konzepte.map((k) => [k.conceptId, k.beherrschung]));
    expect(b.willenserklaerung).toBeLessThan(0.3);
    expect(b.gutachtenstil).toBeGreaterThan(0.3);
    expect(l.muster.find((m) => m.fehlertyp === "wissensluecke")?.haeufigkeit).toBe(1);
    expect(l.empfehlung).not.toBeNull();
  });

  it("verweigert fremde eigene Fälle", async () => {
    const { eigenenFallAnlegen } = await import("@/lib/agenten/orchestrator");
    const f = await eigenenFallAnlegen(NUTZER, "A verkauft B ein Rad. ".repeat(5), "Anspruch?");
    await expect(abgabeVerarbeiten({ ...ABGABE, userId: "22222222-2222-4222-8222-222222222222", caseId: f.id })).rejects.toThrow(/Kein Zugriff/);
    const r = await abgabeVerarbeiten({ ...ABGABE, caseId: f.id });
    expect(r.musterloesungVerfuegbar).toBe(false);
    await expect(musterloesungFuerNutzer(NUTZER, f.id)).rejects.toThrow(/nur für Fälle aus der Bibliothek/);
  });
});
