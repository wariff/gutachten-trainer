import { beforeEach, describe, expect, it, vi } from "vitest";
import { setzeStore, store } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";
import type { Korrektur, Randbemerkung } from "@/lib/korrektur";
import { kurzErgebnis, kurzKorrektur } from "@/lib/vorschau";
import { istWegwerfAdresse } from "@/lib/wegwerf";

const rb = (zeile: number, schwere: Randbemerkung["schwere"], vertretbar = false): Randbemerkung => ({
  zeile, schwere, vertretbar, kategorie: "aufbau", fehlerId: null, kommentar: `K${zeile}`, formulierungsgeruest: null,
});
const korrektur = (r: Randbemerkung[]): Korrektur => ({
  rohpunkte: {} as Korrektur["rohpunkte"], rohpunkteSumme: 50, punkte: 7, spanne: { min: 6, max: 8 }, votum: "v", staerken: ["s"],
  randbemerkungen: r, uebersehen: ["a", "b", "c"], empfehlungen: ["e1", "e2"], erwartungshorizontUnsicher: false, methodikModus: false,
});

describe("Free-Kurzkorrektur", () => {
  it("zeigt die drei schwersten Anmerkungen, zählt aber alle", () => {
    const k = kurzKorrektur(korrektur([rb(1, "gering"), rb(2, "gravierend"), rb(3, "mittel"), rb(4, "gravierend"), rb(5, "positiv"), rb(6, "mittel"), rb(7, "gering", true)]));
    expect(k.randbemerkungen.map((r) => r.zeile)).toEqual([2, 3, 4, 5]); // 3 schwerste + Lob
    expect(k.vorschau.schwere).toEqual({ gravierend: 2, mittel: 2, gering: 1 });
    expect(k.uebersehen).toEqual(["a"]);
    expect(k.vorschau.versteckt).toBe(2 + 2 + 1); // 2 Anmerkungen, 2 Übersehen, 1 Empfehlung
    expect(JSON.stringify(k)).not.toContain("K6");
  });
  it("entfernt Tutor-Hinweise und überzählige Fehlerursachen", () => {
    const e = kurzErgebnis({
      korrektur: korrektur([rb(1, "mittel")]),
      fehler: [{ schwere: "gering" }, { schwere: "gravierend" }, { schwere: "mittel" }, { schwere: "mittel" }],
      tutor: { hinweise: [{ stufe: 1, text: "geheim" }] },
    });
    expect(e.fehler.map((f) => f.schwere)).toEqual(["gravierend", "mittel", "mittel"]);
    expect(e.tutor.hinweise).toEqual([]);
    expect(e.vollversion).toBe(false);
    expect(JSON.stringify(e)).not.toContain("geheim");
  });
});

describe("Wegwerf-Adressen", () => {
  it("erkennt bekannte Dienste inkl. Subdomains", () => {
    expect(istWegwerfAdresse("x@mailinator.com")).toBe(true);
    expect(istWegwerfAdresse("x@foo.yopmail.com")).toBe(true);
    expect(istWegwerfAdresse("max@uni-koeln.de")).toBe(false);
    expect(istWegwerfAdresse("max@gmail.com")).toBe(false);
  });
});

describe("Free-Schutz im Kontingent", () => {
  beforeEach(() => {
    setzeStore(speicherStore());
    vi.unstubAllEnvs();
  });
  it("Tagesbudget aller Free-Nutzer greift kontoübergreifend und Fehlschläge werden erstattet", async () => {
    vi.stubEnv("LOGIN_PFLICHT", "0");
    vi.stubEnv("FREE_TAGESBUDGET_AUSWERTUNG", "2");
    const { verbrauche, erstatte, zeitraumVon } = await import("@/lib/kontingent");
    await verbrauche("konto-a", "auswertung");
    const b = await verbrauche("konto-b", "auswertung");
    await expect(verbrauche("konto-c", "auswertung")).rejects.toThrow(/für heute ausgeschöpft/);
    await erstatte("konto-b", b);
    await expect(verbrauche("konto-c", "auswertung")).resolves.toMatchObject({ plan: "free" });
    expect((await store().nutzung("konto-c", (await zeitraumVon("konto-c")).start)).auswertung).toBe(1);
  });
  it("Monatslimit erreicht → Zähler bleibt stehen (kein Gratis-Nachschub)", async () => {
    vi.stubEnv("LOGIN_PFLICHT", "0");
    const { verbrauche, zeitraumVon } = await import("@/lib/kontingent");
    for (let i = 0; i < 3; i++) await verbrauche("konto-x", "auswertung");
    await expect(verbrauche("konto-x", "auswertung")).rejects.toThrow(/Kontingent für/);
    expect((await store().nutzung("konto-x", (await zeitraumVon("konto-x")).start)).auswertung).toBe(3);
  });
});

describe("Preisänderung", () => {
  it("alte Preise ohne lookup_key behalten ihren Plan über die Metadaten", async () => {
    const { planAusAbo } = await import("@/lib/stripe");
    const sub = (lookup: string | null, meta: Record<string, string>) =>
      ({ status: "active", items: { data: [{ price: { lookup_key: lookup, metadata: meta } }] } }) as unknown as Parameters<typeof planAusAbo>[0];
    expect(planAusAbo(sub("gt_examen_monat", {}))).toBe("examen");
    expect(planAusAbo(sub(null, { gt_plan: "examen" }))).toBe("examen");
    expect(planAusAbo(sub(null, { gt_plan: "plus" }))).toBe("plus");
    expect(planAusAbo(sub(null, {}))).toBe("free");
  });
});
