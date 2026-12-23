import { describe, expect, it } from "vitest";
import { SPRUECHE } from "@/lib/sprueche";

describe("Insel-Sprüche", () => {
  it("100 verschiedene, kurz genug für die Handy-Insel", () => {
    expect(SPRUECHE).toHaveLength(100);
    expect(new Set(SPRUECHE).size).toBe(100);
    for (const s of SPRUECHE) expect(s.length, s).toBeLessThanOrEqual(32);
  });
});
