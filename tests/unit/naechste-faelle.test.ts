import { describe, expect, it } from "vitest";
import { fallKarten } from "@/lib/faelle";
import { gebiet } from "@/lib/format";
import { naechsteFaelle } from "@/lib/naechste-faelle";
import type { Verlauf } from "@/lib/speicher";

const FAELLE = fallKarten();
const JETZT = Date.parse("2026-12-24T12:00:00Z");
const vor = (tage: number) => new Date(JETZT - tage * 86_400_000).toISOString();
const verlauf = (e: Record<string, [punkte: number, tage: number]>): Verlauf =>
  Object.fromEntries(Object.entries(e).map(([id, [punkte, tage]]) => [id, [{ datum: vor(tage), punkte }]])) as Verlauf;
const alle = (punkte: number, tage: number) => verlauf(Object.fromEntries(FAELLE.map((f) => [f.id, [punkte, tage]])));
const o = { jetzt: JETZT };

describe("Nächste Fälle", () => {
  it("beginnt mit Einstiegsfällen, reihum aus den drei Rechtsgebieten", () => {
    const { haupt, weitere, alleFertig } = naechsteFaelle(FAELLE, {}, null, o);
    const liste = [haupt, ...weitere];
    expect(liste).toHaveLength(5);
    expect(liste.every((v) => v.grund === "neu" && v.fall.schwierigkeit === "anfaenger")).toBe(true);
    expect(new Set(liste.slice(0, 3).map((v) => gebiet(v.fall.rechtsgebiet))).size).toBe(3);
    expect(alleFertig).toBe(false);
  });

  it("schlägt zuerst den angefangenen Fall vor", () => {
    const { haupt, weitere } = naechsteFaelle(FAELLE, {}, "stgb-betrug-konzertkarten", o);
    expect(haupt).toMatchObject({ grund: "weitermachen", fall: { id: "stgb-betrug-konzertkarten" } });
    expect(weitere.some((v) => v.fall.id === "stgb-betrug-konzertkarten")).toBe(false);
  });

  it("steigert das Niveau mit den Ergebnissen", () => {
    const drei = verlauf({ "bgb-kaufvertrag-fahrrad": [9, 1], "stgb-diebstahl-handy": [8, 1], "oer-verwaltungsakt-gaststaette": [7, 1] });
    expect(naechsteFaelle(FAELLE, drei, "oer-verwaltungsakt-gaststaette", o).haupt.fall.schwierigkeit).toBe("fortgeschritten");
    const zehn = verlauf(Object.fromEntries(FAELLE.filter((f) => f.schwierigkeit !== "examen").slice(0, 10).map((f) => [f.id, [11, 1]])));
    expect(naechsteFaelle(FAELLE, zehn, null, o).haupt.fall.schwierigkeit).toBe("examen");
  });

  it("holt einen schwachen Fall nach einer Woche zurück, einen guten nicht", () => {
    const v = verlauf({ "bgb-kaufvertrag-fahrrad": [4, 8], "stgb-diebstahl-handy": [12, 8] });
    const { haupt, weitere } = naechsteFaelle(FAELLE, v, "stgb-diebstahl-handy", o);
    const wieder = [haupt, ...weitere].filter((x) => x.grund === "wiederholen").map((x) => x.fall.id);
    expect(haupt.grund).toBe("neu");
    expect(wieder).toEqual(["bgb-kaufvertrag-fahrrad"]);
    expect(naechsteFaelle(FAELLE, verlauf({ "bgb-kaufvertrag-fahrrad": [4, 2] }), null, o).weitere.every((x) => x.grund === "neu")).toBe(true);
  });

  it("hat auch dann Vorschläge, wenn alle Fälle bearbeitet sind: die schwächsten zuerst", () => {
    const v = { ...alle(10, 20), ...verlauf({ "bgb-ebv-ebike": [3, 20], "stgb-urkunde-attest": [5, 20] }) };
    const { haupt, weitere, alleFertig } = naechsteFaelle(FAELLE, v, "bgb-kaufvertrag-fahrrad", o);
    expect(alleFertig).toBe(true);
    expect([haupt.fall.id, weitere[0].fall.id]).toEqual(["bgb-ebv-ebike", "stgb-urkunde-attest"]);
    expect([haupt, ...weitere].every((x) => x.grund === "wiederholen")).toBe(true);
  });
});
