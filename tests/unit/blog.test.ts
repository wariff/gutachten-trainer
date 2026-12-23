import { describe, expect, it } from "vitest";
import { artikelAus, artikelListe, html } from "@/lib/blog";
import { oeffentlicheFaelle } from "@/lib/faelle";

describe("Blog", () => {
  it("liest Kopfzeilen, Doppelpunkte im Titel inklusive", () => {
    const a = artikelAus("x", "---\ntitel: Notwehr: Schema\nstatus: veroeffentlicht\nschlagworte: a, b\n---\nText");
    expect(a).toMatchObject({ titel: "Notwehr: Schema", status: "veroeffentlicht", schlagworte: ["a", "b"], inhalt: "Text" });
  });
  it("Entwürfe bleiben unsichtbar", () => {
    expect(artikelAus("x", "---\ntitel: T\n---\nText").status).toBe("entwurf");
  });
  it("Startartikel sind vollständig und verweisen auf existierende Fälle", () => {
    const ids = new Set(oeffentlicheFaelle().map((f) => f.id));
    const liste = artikelListe();
    expect(liste.length).toBeGreaterThanOrEqual(6);
    for (const a of liste) {
      expect(a.beschreibung.length).toBeGreaterThan(60);
      expect(a.datum).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (a.fall) expect(ids.has(a.fall)).toBe(true);
      expect(html(a.inhalt)).toContain("<h2");
    }
  });
});
