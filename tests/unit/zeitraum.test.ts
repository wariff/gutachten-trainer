import { beforeEach, describe, expect, it } from "vitest";
import { setzeStore, store } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";
import { ereignisVerarbeiten } from "@/lib/stripe";
import { aeltesterStart, zeitraum } from "@/lib/zeitraum";

const abo = (o: object) => ({ plan: "plus" as const, anker: null, periodeEnde: null, erstelltAm: null, ...o });
const am = (t: string) => new Date(`${t}T11:00:00Z`);

describe("Monatszeitraum ab Abo-Beginn", () => {
  it.each([
    ["2026-12-14", "2026-12-14", "2026-12-14", "2027-01-14"],
    ["2026-12-14", "2027-01-13", "2026-12-14", "2027-01-14"],
    ["2026-12-14", "2027-01-14", "2027-01-14", "2027-02-14"],
    ["2027-01-31", "2027-02-27", "2027-01-31", "2027-02-28"],
    ["2027-01-31", "2027-02-28", "2027-02-28", "2027-03-31"],
    ["2027-01-31", "2027-03-30", "2027-02-28", "2027-03-31"],
    ["2028-01-30", "2028-02-29", "2028-02-29", "2028-03-30"],
  ])("Beginn %s, heute %s", (beginn, heute, start, ende) => {
    expect(zeitraum(abo({ anker: `${beginn}T11:00:00Z` }), am(heute))).toEqual({ start, ende });
  });
  it("schließt über zwei Jahre lückenlos an, für jeden Tag im Monat", () => {
    for (let n = 1; n <= 31; n++) {
      const a = abo({ anker: `2027-01-${String(n).padStart(2, "0")}T11:00:00Z` });
      let vor = zeitraum(a, am("2027-02-01"));
      for (let i = 1; i < 730; i++) {
        const heute = new Date(am("2027-02-01").getTime() + i * 864e5);
        const z = zeitraum(a, heute);
        if (z.start !== vor.start) expect(z.start).toBe(vor.ende);
        expect(z.start >= aeltesterStart(heute)).toBe(true); // die Betreiber-Übersicht lädt ihn mit
        vor = z;
      }
    }
  });
  it("rechnet mit deutschem Datum und ohne eigenes Abo ab der Registrierung", () => {
    expect(zeitraum(abo({ anker: "2026-12-14T23:30:00Z" }), am("2026-12-20")).start).toBe("2026-12-15");
    expect(zeitraum(abo({ plan: "free", anker: "2026-12-14T11:00:00Z", erstelltAm: "2026-11-03T11:00:00Z" }), am("2026-12-20")).start).toBe("2026-12-03");
    expect(zeitraum(abo({ periodeEnde: "2027-01-09T11:00:00Z" }), am("2026-12-20")).start).toBe("2026-12-09");
  });
});

describe("Beginn aus Stripe", () => {
  beforeEach(() => setzeStore(speicherStore()));
  const sek = (t: string) => am(t).getTime() / 1000;
  const melde = (id: string, anker: string, status = "active", type = "customer.subscription.updated") => ereignisVerarbeiten({
    id, type, data: { object: { customer: "cus_1", metadata: { user_id: "u1" }, status, billing_cycle_anchor: sek(anker), items: { data: [{ price: { lookup_key: "gt_plus_monat" }, current_period_end: sek("2027-01-14") }] } } },
  } as never);
  it("bleibt beim Tarifwechsel bestehen und beginnt erst mit einem neuen Abo neu", async () => {
    await melde("e1", "2026-12-14");
    await melde("e2", "2026-12-20"); // Wechsel auf Jahreszahlung setzt den Tag bei Stripe neu
    expect((await store().abo("u1")).anker).toContain("2026-12-14");
    await melde("e3", "2026-12-14", "canceled", "customer.subscription.deleted");
    await melde("e4", "2027-02-05");
    expect(await store().abo("u1")).toMatchObject({ plan: "plus", anker: am("2027-02-05").toISOString() });
  });
});
