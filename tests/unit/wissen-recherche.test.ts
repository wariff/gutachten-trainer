import { beforeEach, describe, expect, it } from "vitest";
import { setzeStore } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";
import { normenPruefen } from "@/lib/qualitaet/normen";
import { ERLAUBTE_QUELLEN, RECHERCHE, wissenFinden } from "@/lib/wissen/recherche";

/**
 * Qualitätstor für die automatische Recherche: Nur wenn diese Tests bestehen, geht ein Update live.
 */
beforeEach(() => setzeStore(speicherStore()));
const DATUM = /^\d{4}-\d{2}-\d{2}$/;

describe("Recherchierte Wissensbasis", () => {
  it("IDs sind eindeutig und gut geformt", () => {
    const ids = RECHERCHE.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("jeder Eintrag hat eine zulässige Quelle, Datum und eigenen Text", () => {
    for (const e of RECHERCHE) {
      const u = new URL(e.quelle.url);
      expect(u.protocol, e.id).toBe("https:");
      expect(ERLAUBTE_QUELLEN as readonly string[], `${e.id}: Quelle ${u.host}`).toContain(u.host);
      expect(e.quelle.titel.trim().length, e.id).toBeGreaterThan(3);
      expect(e.quelle.abgerufen, e.id).toMatch(DATUM);
      expect(e.aufgenommen, e.id).toMatch(DATUM);
      expect(e.text.length, e.id).toBeGreaterThanOrEqual(20);
      expect(e.text.length, e.id).toBeLessThanOrEqual(700);
      expect(e.stichwoerter.length, e.id).toBeGreaterThan(0);
      // Keine längeren wörtlichen Übernahmen: Zitate in Anführungszeichen höchstens 20 Wörter.
      for (const z of e.text.match(/[„"“]([^"“”]+)[“”"]/g) ?? []) expect(z.split(/\s+/).length, `${e.id}: Zitat zu lang`).toBeLessThanOrEqual(20);
    }
  });

  it("alle Normzitate bestehen den Normen-Check", async () => {
    for (const e of RECHERCHE) {
      const p = await normenPruefen(e.text);
      expect(p.fehlerhaft.map((b) => `${b.zitat.art}${b.zitat.nummer} ${b.zitat.gesetz}: ${b.grund}`), e.id).toEqual([]);
    }
  });

  it("Suche liefert passende Einträge", () => {
    for (const e of RECHERCHE.slice(0, 20)) expect(wissenFinden(e.stichwoerter[0]).map((x) => x.id)).toContain(e.id);
    expect(wissenFinden("")).toEqual([]);
  });
});
