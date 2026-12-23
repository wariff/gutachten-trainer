import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { normLookup } from "@/lib/agenten/werkzeuge";
import { setzeStore } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";

// Läuft nur, wenn `npm run normen:import` die amtlichen Daten geladen hat.
describe.skipIf(!existsSync("data/normen/bgb.json"))("norm_lookup mit amtlichen Daten", () => {
  it("findet § 433 BGB und meldet Unbekanntes", async () => {
    setzeStore(speicherStore());
    expect(await normLookup.ausfuehren({ gesetz: "bgb", paragraph: "§ 433 Abs. 1 S. 1" })).toContain("Kaufvertrag");
    expect(await normLookup.ausfuehren({ gesetz: "BGB", paragraph: "99999" })).toMatch(/Nicht in der Normen-Datenbank/);
  });
});
