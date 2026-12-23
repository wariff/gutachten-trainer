import { beforeEach, describe, expect, it } from "vitest";
import { setzeStore, store } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";
import { abgleichen, lokaleAenderungen, pruefsumme, roh, type Basis } from "@/lib/sync-logik";
import { synchronisierbar } from "@/lib/sync-regeln";

const r = (w: unknown) => roh(w);
const b = (w: unknown, t: string) => ({ h: pruefsumme(roh(w)), t });

describe("Abgleich Gerät ↔ Konto", () => {
  it("neues Gerät mit leerem Speicher übernimmt alles aus dem Konto", () => {
    const e = abgleichen({}, [{ schluessel: "entwurf:a", wert: "Text", aktualisiertAm: "t1" }], {});
    expect(e.lokalSchreiben).toEqual({ "entwurf:a": r("Text") });
    expect(e.hochladen).toEqual({});
    expect(e.basis["entwurf:a"]).toEqual(b("Text", "t1"));
  });

  it("erster Login: Daten vom Gerät werden ins Konto hochgeladen", () => {
    const e = abgleichen({ "entwurf:a": r("lokal"), niveau: r("examen") }, [], {});
    expect(e.hochladen).toEqual({ "entwurf:a": "lokal", niveau: "examen" });
    expect(e.lokalSchreiben).toEqual({});
  });

  it("nur Server geändert → übernehmen; nur Gerät geändert → hochladen", () => {
    const basis: Basis = { x: b("alt", "t1"), y: b("alt", "t1") };
    const e = abgleichen({ x: r("alt"), y: r("neu lokal") }, [
      { schluessel: "x", wert: "neu server", aktualisiertAm: "t2" },
      { schluessel: "y", wert: "alt", aktualisiertAm: "t1" },
    ], basis);
    expect(e.lokalSchreiben).toEqual({ x: r("neu server") });
    expect(e.hochladen).toEqual({ y: "neu lokal" });
  });

  it("Löschungen werden übertragen", () => {
    const basis: Basis = { weg: b(1, "t1"), auchweg: b(2, "t1") };
    const e = abgleichen({ auchweg: r(2) }, [{ schluessel: "weg", wert: 1, aktualisiertAm: "t1" }], basis);
    expect(e.serverLoeschen).toEqual(["weg"]); // lokal gelöscht
    expect(e.lokalLoeschen).toEqual(["auchweg"]); // im Konto gelöscht
  });

  it("Konflikt: Verlauf wird vereinigt, Fehlerprofil per Maximum, Text: der längere", () => {
    const basis: Basis = { verlauf: b({}, "t0"), fehlerprofil: b({}, "t0"), "entwurf:a": b("", "t0") };
    const e = abgleichen(
      {
        verlauf: r({ f1: [{ punkte: 5, datum: "2026-01-01" }] }),
        fehlerprofil: r({ aufbau: 3, sprache: 1 }),
        "entwurf:a": r("kurz"),
      },
      [
        { schluessel: "verlauf", wert: { f1: [{ punkte: 9, datum: "2026-02-01" }], f2: [{ punkte: 7, datum: "2026-01-15" }] }, aktualisiertAm: "t1" },
        { schluessel: "fehlerprofil", wert: { aufbau: 1, sprache: 4 }, aktualisiertAm: "t1" },
        { schluessel: "entwurf:a", wert: "viel längerer Text", aktualisiertAm: "t1" },
      ],
      basis,
    );
    expect(e.hochladen.verlauf).toEqual({ f1: [{ punkte: 5, datum: "2026-01-01" }, { punkte: 9, datum: "2026-02-01" }], f2: [{ punkte: 7, datum: "2026-01-15" }] });
    expect(e.hochladen.fehlerprofil).toEqual({ aufbau: 3, sprache: 4 });
    expect(e.hochladen["entwurf:a"]).toBe("viel längerer Text");
    expect(e.lokalSchreiben["entwurf:a"]).toBe(r("viel längerer Text"));
  });

  it("laufende Änderungen erkennen", () => {
    expect(lokaleAenderungen({ a: r(1), b: r(2) }, { a: b(1, "t"), c: b(3, "t") })).toEqual({ hochladen: { b: 2 }, loeschen: ["c"] });
  });

  it("Menü-Einstellungen bleiben pro Gerät", () => {
    expect(synchronisierbar("menu-eingeklappt")).toBe(false);
    expect(synchronisierbar("__sync")).toBe(false);
    expect(synchronisierbar("entwurf:bgb-kaufvertrag-fahrrad")).toBe(true);
    expect(synchronisierbar("../etc")).toBe(false);
  });
});

describe("Sync-Schnittstelle", () => {
  beforeEach(() => setzeStore(speicherStore()));
  it("speichert und liest pro Konto, getrennt nach Nutzern", async () => {
    await store().datenSchreiben("u1", { "entwurf:a": "x" }, []);
    await store().datenSchreiben("u2", { "entwurf:a": "y" }, []);
    await store().datenSchreiben("u1", {}, ["entwurf:a"]);
    expect(await store().datenLesen("u1")).toEqual([]);
    expect((await store().datenLesen("u2"))[0]).toMatchObject({ schluessel: "entwurf:a", wert: "y" });
  });
});
