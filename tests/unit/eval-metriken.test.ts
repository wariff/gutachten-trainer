import { describe, expect, it } from "vitest";
import { diagnoseVergleich, fremdeNormen, loeserAbdeckung } from "@/lib/eval/metriken";

const L = { gesamtergebnis: "x", pruefungspunkte: [{ gliederung: "A.", titel: "Anspruch aus § 433 I 1 BGB", obersatz: "", definition: "Willenserklärung ist …", subsumtion: "Zugang nach § 130 BGB", ergebnis: "", normen: ["§ 433 I 1 BGB", "§ 999 BGB"], schwerpunkt: "hoch" as const, konzepte: [] }] };

describe("Goldstandard-Metriken", () => {
  it("Abdeckung der Prüfpunkte", () => expect(loeserAbdeckung(L, ["§ 433", "Willenserklärung", "Anfechtung"])).toBeCloseTo(2 / 3));
  it("findet nicht belegte Normen", () => expect(fremdeNormen(L, ["§ 433 I 1 BGB"])).toEqual(["§ 999 BGB"]));
  it("Recall und Falschmeldungen", () => {
    const r = diagnoseVergleich([{ zeile: 3, typ: "wissensluecke" }, { zeile: 9, typ: "aufbaufehler" }], [{ zeile: 4, typ: "wissensluecke" }, { zeile: 1, typ: "formulierungsfehler" }]);
    expect(r.recall).toBe(0.5);
    expect(r.falschmeldungen).toBe(0.5);
  });
});
