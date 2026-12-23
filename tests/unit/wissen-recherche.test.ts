import { beforeEach, describe, expect, it } from "vitest";
import { setzeStore } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";
import { normenPruefen } from "@/lib/qualitaet/normen";
import { eintragMaengel, RECHERCHE, wissenFinden, type WissensEintrag } from "@/lib/wissen/recherche";

/**
 * Qualitätstor für die automatische Recherche: Nur wenn diese Tests bestehen, geht ein Update live.
 */
beforeEach(() => setzeStore(speicherStore()));

describe("Recherchierte Wissensbasis", () => {
  it("IDs sind eindeutig und gut geformt", () => {
    const ids = RECHERCHE.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("jeder Eintrag besteht die formale Prüfung (Quelle, Lizenz, Länge, Zitate)", () => {
    for (const e of RECHERCHE) expect(eintragMaengel(e), e.id).toEqual([]);
  });

  it("die formale Prüfung erkennt Verstöße zuverlässig", () => {
    const gut: WissensEintrag = {
      id: "test-eintrag", thema: "gutachtenstil", rechtsgebiet: "allgemein", stichwoerter: ["obersatz"],
      text: "Der Obersatz nennt die zu prüfende Rechtsfolge und die Norm, aus der sie sich ergeben kann.",
      quelle: { titel: "Beispielquelle", url: "https://www.zjs-online.com/index.php", abgerufen: "2026-12-23" }, aufgenommen: "2026-12-23",
    };
    expect(eintragMaengel(gut)).toEqual([]);
    expect(eintragMaengel({ ...gut, quelle: { ...gut.quelle, url: "https://beck-online.beck.de/x" } })).toContain("Quelle beck-online.beck.de nicht zulässig");
    expect(eintragMaengel({ ...gut, quelle: { ...gut.quelle, url: "https://openrewi.org/publikation/x/" } })).toContain("Lizenzangabe CC BY-SA 4.0 fehlt");
    expect(eintragMaengel({ ...gut, lizenz: "CC BY-SA 4.0", quelle: { ...gut.quelle, url: "https://openrewi.org/publikation/x/" } })).toEqual([]);
    expect(eintragMaengel({ ...gut, text: `„${"wort ".repeat(25).trim()}“ – so die Quelle.` })).toContain("wörtliches Zitat über 20 Wörter");
    expect(eintragMaengel({ ...gut, aufgenommen: "23.12.2026" })).toContain("Datum ungültig");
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
