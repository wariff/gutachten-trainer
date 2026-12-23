import { beforeEach, describe, expect, it } from "vitest";
import { setzeStore } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";
import { normenPruefen, objektBereinigen, saetzeOhne, zitateFinden } from "@/lib/qualitaet/normen";

beforeEach(() => setzeStore(speicherStore()));

describe("Normzitate erkennen", () => {
  it("erkennt gängige Schreibweisen", () => {
    const z = zitateFinden("Anspruch aus § 433 II BGB und § 823 Abs. 1 BGB; Art. 8 I GG; § 242 I StGB; §§ 280 I, 281 BGB.");
    expect(z.map((x) => `${x.art}${x.nummer} ${x.gesetz}`)).toEqual(["§433 BGB", "§823 BGB", "Art.8 GG", "§242 StGB", "§280 BGB", "§281 BGB"]);
  });
  it("verbindet nichts über Satzgrenzen oder über ein Art.-Zitat hinweg", () => {
    const z = zitateFinden("§ 1004 analog i.V.m. Art. 14 GG. Siehe § 3. Der Kläger ist BGB-Gesellschafter.");
    expect(z.map((x) => `${x.art}${x.nummer} ${x.gesetz}`)).toEqual(["Art.14 GG"]);
  });
});

describe("Normen-Check gegen die Datenbank", () => {
  it("bestätigt echte Normen und findet erfundene", async () => {
    const p = await normenPruefen("Nach § 433 BGB, § 9999 BGB, Art. 8 GG, § 8 GG und § 15 VersG.");
    expect(p.geprueft.map((z) => z.nummer)).toEqual(["433", "8"]);
    expect(p.fehlerhaft.map((b) => [b.zitat.nummer, b.grund])).toEqual([["9999", "gibt_es_nicht"], ["8", "falsche_zitierweise"]]);
    expect(p.nichtPruefbar.map((z) => z.gesetz)).toEqual(["VersG"]);
  });
  it("entfernt nur Sätze mit fehlerhaften Zitaten", async () => {
    const text = "Prüfe § 433 Abs. 2 BGB. Ferner gilt § 9999 BGB. Das Ergebnis steht fest.";
    const p = await normenPruefen(text);
    expect(saetzeOhne(text, p.fehlerhaft)).toBe("Prüfe § 433 Abs. 2 BGB. Das Ergebnis steht fest.");
    expect(objektBereinigen({ a: [text] }, p.fehlerhaft)).toEqual({ a: ["Prüfe § 433 Abs. 2 BGB. Das Ergebnis steht fest."] });
  });
});
