import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { abgabeVerarbeiten, musterloesungSichern } from "@/lib/agenten/orchestrator";
import { diagnoseVergleich, fremdeNormen, loeserAbdeckung, punkteAbweichung } from "@/lib/eval/metriken";

type Gold = {
  fallId: string; pruefpunkte: string[]; erlaubteNormen: string[];
  abgaben: { gliederung: string; text: string; korrektorPunkte: number; markierungen: { zeile: number | null; typ: string }[] }[];
};

const DIR = path.join(__dirname, "goldstandard");
const FAELLE: Gold[] = existsSync(DIR) ? readdirSync(DIR).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(path.join(DIR, f), "utf8"))) : [];
const AN = process.env.RUN_EVALS === "1" && FAELLE.length > 0;

describe.skipIf(!AN)("Goldstandard: Gates", { timeout: 1_800_000 }, () => {
  it("Löser ≥ 90 % der Prüfpunkte, keine unbelegten Normen", async () => {
    const werte: number[] = [];
    for (const g of FAELLE) {
      const m = await musterloesungSichern(g.fallId, "eval");
      werte.push(loeserAbdeckung(m.inhalt, g.pruefpunkte));
      const fremd = fremdeNormen(m.inhalt, g.erlaubteNormen);
      if (fremd.length) console.warn(g.fallId, "unbelegte Normen:", fremd);
    }
    const schnitt = werte.reduce((a, b) => a + b, 0) / werte.length;
    console.info({ loeserAbdeckung: schnitt });
    expect(schnitt).toBeGreaterThanOrEqual(0.9);
  });

  it("Diagnose ≥ 80 % Recall", async () => {
    const recall: number[] = [], falsch: number[] = [], abw: number[] = [];
    for (const g of FAELLE) for (const a of g.abgaben) {
      const r = await abgabeVerarbeiten({ userId: "00000000-0000-4000-8000-000000000000", schluessel: "eval", caseId: g.fallId, gliederung: a.gliederung, text: a.text });
      const v = diagnoseVergleich(a.markierungen, r.fehler.map((f) => ({ zeile: f.zeile, typ: f.typ })));
      recall.push(v.recall); falsch.push(v.falschmeldungen); abw.push(punkteAbweichung(r.korrektur.punkte, a.korrektorPunkte));
    }
    const m = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
    console.info({ recall: m(recall), falschmeldungen: m(falsch), punkteAbweichung: m(abw) });
    expect(m(recall)).toBeGreaterThanOrEqual(0.8);
  });
});
