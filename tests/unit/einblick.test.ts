import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** Das Karussell auf der Startseite zeigt Bilder aus public/einblick – fehlt eines, bleibt eine Folie leer. */
describe("Einblick-Karussell", () => {
  const quelle = readFileSync(join(process.cwd(), "app", "Einblick.tsx"), "utf8");
  const ids = [...quelle.matchAll(/^\s+id: "([a-z-]+)",$/gm)].map((m) => m[1]);

  it("hat mehrere Folien mit eindeutigen Kennungen", () => {
    expect(ids.length).toBeGreaterThanOrEqual(3);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("findet zu jeder Folie das Laptop- und das Handy-Bild", () => {
    for (const id of ids) {
      for (const datei of [`${id}.webp`, `${id}-mobil.webp`]) {
        const pfad = join(process.cwd(), "public", "einblick", datei);
        expect(existsSync(pfad), `${datei} fehlt – „npm run einblick“ ausführen`).toBe(true);
        // Bilder sollen die Startseite nicht ausbremsen
        expect(statSync(pfad).size, `${datei} ist zu groß`).toBeLessThan(300 * 1024);
      }
    }
  });

  it("erzeugt im Skript genau die Bilder, die das Karussell zeigt", () => {
    const skript = readFileSync(join(process.cwd(), "scripts", "einblick-bilder.mjs"), "utf8");
    const ansichten = skript.slice(skript.indexOf("const ANSICHTEN = ["), skript.indexOf("const json = "));
    const erzeugt = [...ansichten.matchAll(/^\s+id: "([a-z-]+)",$/gm)].map((m) => m[1]);
    expect(erzeugt.sort()).toEqual([...ids].sort());
  });
});
