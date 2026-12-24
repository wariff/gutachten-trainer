import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LoeserSchema } from "@/lib/agenten/schemas";
import { musterloesungAlsText } from "@/lib/agenten/orchestrator";
import { FAELLE, fallMeta } from "@/lib/faelle";
import { findeKonzept } from "@/lib/konzepte";
import { musterloesungenLesen } from "@/lib/musterloesungen";
import { befundText, normenPruefen, zitateFinden } from "@/lib/qualitaet";

const ORDNER = "inhalte/musterloesungen";
const alle = musterloesungenLesen(readdirSync(ORDNER).filter((d) => d.endsWith(".txt")).map((d) => readFileSync(`${ORDNER}/${d}`, "utf8")).join("\n"));

describe("Redaktionelle Musterlösungen", () => {
  it("decken alle Fälle ab, deren Lösung nicht schon in der Datenbank liegt", () => {
    const vorhanden = ["bgb-kaufvertrag-fahrrad", "stgb-raub-handtasche", "oer-verwaltungsakt-gaststaette"];
    expect([...alle.keys()].sort()).toEqual(FAELLE.map((f) => f.id).filter((id) => !vorhanden.includes(id)).sort());
  });

  it.each([...alle])("%s ist vollständig, zitiert richtig und passt zur Lösungsskizze", async (id, m) => {
    LoeserSchema.parse(m);
    expect(m.gesamtergebnis).not.toBe("");
    expect(m.pruefungspunkte.some((p) => p.schwerpunkt === "hoch")).toBe(true);
    for (const p of m.pruefungspunkte) {
      expect([p.obersatz, p.subsumtion, p.ergebnis].every((t) => t.length > 10), `${p.gliederung} ${p.titel}`).toBe(true);
      expect(p.konzepte.filter((k) => !findeKonzept(k))).toEqual([]);
    }
    const konzepte = new Set(m.pruefungspunkte.flatMap((p) => p.konzepte));
    expect(fallMeta(id).konzepte.filter((k) => !konzepte.has(k))).toEqual([]);
    const text = musterloesungAlsText(m);
    expect(text).not.toMatch(/[—–]|\bSkizze|\(\+\)|\(-\)|  /);
    expect((await normenPruefen(text)).fehlerhaft.map(befundText)).toEqual([]);
    // Jede Norm der Skizze kommt in der Lösung vor.
    const zitiert = (t: string) => new Set(zitateFinden(t).filter((z) => !/^[IVX]+$/.test(z.gesetz)).map((z) => `${z.nummer} ${z.gesetz}`));
    const skizze = FAELLE.find((f) => f.id === id)!.loesungsskizze.split("Typische Fehler:")[0];
    const loesung = zitiert(text);
    expect([...zitiert(skizze)].filter((n) => !loesung.has(n))).toEqual([]);
  });
});
