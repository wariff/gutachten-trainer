import { beforeEach, describe, expect, it } from "vitest";
import { adminSecretStimmt, adminToken, adminTokenGueltig } from "@/lib/admin";
import { zeitraumVon } from "@/lib/kontingent";
import { setzeStore, store } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";

beforeEach(() => {
  process.env.ADMIN_SECRET = "x".repeat(32);
  setzeStore(speicherStore());
});

describe("Betreiber-Zugang", () => {
  it("akzeptiert nur das richtige Secret und nur ausreichend lange Secrets", () => {
    expect(adminSecretStimmt("x".repeat(32))).toBe(true);
    expect(adminSecretStimmt("x".repeat(31))).toBe(false);
    process.env.ADMIN_SECRET = "kurz";
    expect(adminSecretStimmt("kurz")).toBe(false);
    expect(adminToken()).toBeNull();
  });
  it("Token läuft ab, lässt sich nicht fälschen und wird mit neuem Secret ungültig", () => {
    const t = adminToken(1000)!;
    expect(adminTokenGueltig(t, 2000)).toBe(true);
    expect(adminTokenGueltig(t, 1000 + 13 * 3600_000)).toBe(false);
    const [ablauf, sig] = t.split(".");
    expect(adminTokenGueltig(`${Number(ablauf) + 1}.${sig}`, 2000)).toBe(false);
    expect(adminTokenGueltig(undefined)).toBe(false);
    process.env.ADMIN_SECRET = "y".repeat(32);
    expect(adminTokenGueltig(t, 2000)).toBe(false);
  });
  it("Übersicht listet nur Konten mit E-Mail samt Monatsverbrauch", async () => {
    const s = store();
    await s.kontoVerknuepfen("u1", "a1", "a@example.org");
    await s.nutzerSichern("anon");
    await s.nutzungErhoehen("u1", (await zeitraumVon("u1")).start, "auswertung", 2);
    await s.aboSetzen("u1", { plan: "plus" });
    const { konten } = await s.adminKonten();
    expect(konten).toHaveLength(1);
    expect(konten[0]).toMatchObject({ email: "a@example.org", plan: "plus", nutzung: { auswertung: 2 } });
  });
});
