import { describe, expect, it } from "vitest";
import { notenSpanne, notenstufe, rohpunkteZuNote, SCHWELLEN } from "@/lib/noten";

describe("rohpunkteZuNote", () => {
  it("trifft jede Schwelle exakt und knapp darunter", () => {
    for (let i = 0; i < SCHWELLEN.length - 1; i++) {
      const [s, note] = SCHWELLEN[i];
      expect(rohpunkteZuNote(s)).toBe(note);
      expect(rohpunkteZuNote(s - 0.5)).toBe(SCHWELLEN[i + 1][1]);
    }
  });
  it("Passauer Grenzfall 62/63 Rohpunkte", () => {
    expect(rohpunkteZuNote(62)).toBe(9);
    expect(rohpunkteZuNote(62.5)).toBe(9);
    expect(rohpunkteZuNote(63)).toBe(10);
  });
  it("Bestehensgrenze bei 50", () => {
    expect(rohpunkteZuNote(49.9)).toBe(3);
    expect(rohpunkteZuNote(50)).toBe(4);
  });
  it("klemmt ungültige Werte", () => {
    expect(rohpunkteZuNote(-5)).toBe(0);
    expect(rohpunkteZuNote(140)).toBe(18);
    expect(rohpunkteZuNote(Number.NaN)).toBe(0);
  });
  it("ist monoton steigend", () => {
    let vorher = -1;
    for (let rp = 0; rp <= 100; rp += 0.5) {
      const n = rohpunkteZuNote(rp);
      expect(n).toBeGreaterThanOrEqual(vorher);
      vorher = n;
    }
  });
});

describe("notenSpanne / notenstufe", () => {
  it("Spanne ±1 innerhalb 0–18", () => {
    expect(notenSpanne(57)).toEqual({ min: 7, max: 9, mitte: 8 });
    expect(notenSpanne(0)).toEqual({ min: 0, max: 1, mitte: 0 });
    expect(notenSpanne(100)).toEqual({ min: 17, max: 18, mitte: 18 });
  });
  it("Notenstufen-Labels", () => {
    expect(notenstufe(8).label).toBe("befriedigend");
    expect(notenstufe(0).label).toBe("ungenügend");
    expect(notenstufe(16).label).toBe("sehr gut");
  });
});
