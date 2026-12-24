import { beforeEach, describe, expect, it } from "vitest";
import { artikelListe } from "@/lib/blog";
import { setzeStore } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";
import { normenPruefen } from "@/lib/qualitaet/normen";

beforeEach(() => setzeStore(speicherStore()));

describe("Blog-Qualität", () => {
  it("zitiert in keinem veröffentlichten Artikel eine erfundene oder falsch zitierte Norm", async () => {
    for (const a of artikelListe()) {
      const p = await normenPruefen(`${a.titel}. ${a.beschreibung}. ${a.inhalt}`);
      expect([a.slug, p.fehlerhaft.map((b) => `${b.zitat.art}${b.zitat.nummer} ${b.zitat.gesetz}: ${b.grund}`)]).toEqual([a.slug, []]);
    }
  });
  it("hat Pflichtangaben für SEO: Titel ≤ 70, Beschreibung 70–160 Zeichen, eindeutige Slugs, Schlagworte", () => {
    const slugs = new Set<string>();
    for (const a of artikelListe()) {
      expect([a.slug, a.titel.length <= 70]).toEqual([a.slug, true]);
      expect([a.slug, a.beschreibung.length >= 70 && a.beschreibung.length <= 160]).toEqual([a.slug, true]);
      expect(a.schlagworte.length).toBeGreaterThanOrEqual(3);
      expect(slugs.has(a.slug)).toBe(false);
      slugs.add(a.slug);
    }
  });
});
