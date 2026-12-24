import { beforeEach, describe, expect, it } from "vitest";
import { setzeStore } from "@/lib/db";
import { bibliotheksFall } from "@/lib/db/bibliothek";
import { speicherStore } from "@/lib/db/speicher";
import { fachgebietVon } from "@/lib/agenten/experten";
import { FAELLE, FALL_META, fallKarten, oeffentlicheFaelle } from "@/lib/faelle";
import { gebiet, unterGebiet } from "@/lib/format";
import { KONZEPTE } from "@/lib/konzepte";
import { MAX } from "@/lib/llm/route-helfer";
import { normenPruefen } from "@/lib/qualitaet/normen";

beforeEach(() => setzeStore(speicherStore()));

describe("Fallbibliothek", () => {
  it("hat eindeutige Fälle mit allen Angaben", () => {
    expect(new Set(FAELLE.map((f) => f.id)).size).toBe(FAELLE.length);
    expect(new Set(FAELLE.map((f) => f.titel)).size).toBe(FAELLE.length);
    for (const f of FAELLE) {
      expect(f.id).toMatch(/^(bgb|stgb|oer)-[a-z0-9-]+$/);
      expect([f.id, f.sachverhalt.length > 150 && f.sachverhalt.length <= MAX.sachverhalt]).toEqual([f.id, true]);
      expect([f.id, f.fallfrage.length <= MAX.fallfrage && /\?|zu prüfen\.$/.test(f.fallfrage)]).toEqual([f.id, true]);
      expect([f.id, !!gebiet(f.rechtsgebiet) && !!unterGebiet(f.rechtsgebiet)]).toEqual([f.id, true]);
    }
  });

  it("deckt jedes Rechtsgebiet auf jeder Stufe ab", () => {
    for (const g of ["Zivilrecht", "Strafrecht", "Öffentliches Recht"]) for (const s of ["anfaenger", "fortgeschritten", "examen"]) {
      expect([g, s, FAELLE.some((f) => gebiet(f.rechtsgebiet) === g && FALL_META[f.id].schwierigkeit === s)]).toEqual([g, s, true]);
    }
  });

  it("ordnet jedem Fall bekannte Konzepte zu und benutzt jedes Konzept", () => {
    const ids = new Set(KONZEPTE.map((k) => k.id));
    expect(ids.size).toBe(KONZEPTE.length);
    const benutzt = new Set(FAELLE.flatMap((f) => FALL_META[f.id].konzepte));
    for (const f of FAELLE) expect([f.id, FALL_META[f.id].konzepte.length > 0, FALL_META[f.id].konzepte.filter((k) => !ids.has(k))]).toEqual([f.id, true, []]);
    expect([...ids].filter((k) => !benutzt.has(k))).toEqual([]);
  });

  it("schließt jede Skizze mit Schwerpunkt, Ergebnis und typischen Fehlern ab", () => {
    for (const f of FAELLE) {
      expect([f.id, /^Schwerpunkt: /m.test(f.loesungsskizze), /^Ergebnis: /m.test(f.loesungsskizze), /\nTypische Fehler: .+\.$/.test(f.loesungsskizze)]).toEqual([f.id, true, true, true]);
    }
  });

  it("zitiert in Fällen und Konzepten keine erfundene Norm", async () => {
    for (const f of FAELLE) {
      const p = await normenPruefen(`${f.sachverhalt}\n${f.fallfrage}\n${f.loesungsskizze}`);
      expect([f.id, p.fehlerhaft.map((b) => `${b.zitat.roh}: ${b.grund}`)]).toEqual([f.id, []]);
    }
    for (const k of KONZEPTE) {
      const p = await normenPruefen(`${k.name}\n${k.definition}\n${k.merksatz}`);
      expect([k.id, p.fehlerhaft.map((b) => `${b.zitat.roh}: ${b.grund}`)]).toEqual([k.id, []]);
    }
  });

  it("gibt keine Lösungsskizze und keine Konzepte an den Browser", () => {
    for (const f of [...oeffentlicheFaelle(), ...fallKarten()]) expect(Object.keys(f)).not.toEqual(expect.arrayContaining(["loesungsskizze"]));
    expect(Object.keys(oeffentlicheFaelle()[0]).sort()).toEqual(["fallfrage", "id", "rechtsgebiet", "sachverhalt", "schwierigkeit", "titel"]);
    expect(Object.keys(fallKarten()[0]).sort()).toEqual(["fallfrage", "id", "rechtsgebiet", "schwierigkeit", "titel"]);
  });

  it("schickt jeden Fall zur passenden Fach-Expertin", () => {
    for (const f of FAELLE) {
      const soll = f.id.startsWith("bgb") ? "zivilrecht" : f.id.startsWith("stgb") ? "strafrecht" : unterGebiet(f.rechtsgebiet) === "Verwaltungsrecht" ? "verwaltungsrecht" : "staatsrecht";
      expect([f.id, fachgebietVon(bibliotheksFall(f.id)!)]).toEqual([f.id, soll]);
    }
  });
});
