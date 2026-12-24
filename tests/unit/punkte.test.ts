import { beforeEach, describe, expect, it, vi } from "vitest";
import { setzeStore, store } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";
import { aboSicherstellen, erstatte, KI_KOSTEN, mitDeckel, verbrauche, zeitraumVon } from "@/lib/kontingent";
import { kostenBuchen } from "@/lib/llm/budget";
import { PLAENE, PUNKT_DECKEL_CENT, PUNKTE_PAKETE, PUNKTE_PREIS, type Kontingentart } from "@/lib/plaene";
import { KI_REST, PUNKTE, punkteAktiv, punkteStand } from "@/lib/punkte";
import { ereignisVerarbeiten } from "@/lib/stripe";

const uid = "00000000-0000-4000-8000-0000000000d1";
vi.mock("@/lib/nutzer", () => ({ nutzerId: async () => uid }));
const { POST: checkout } = await import("@/app/api/stripe/checkout/route");
const cent = (n: number) => ({ input_tokens: 0, output_tokens: Math.round((n / 184) * 100_000) }); // Opus

const kauf = (o: object = {}, id = "cs_1", type = "checkout.session.completed", evt = `evt_${Math.random()}`) =>
  ereignisVerarbeiten({ id: evt, type, data: { object: { id, mode: "payment", payment_status: "paid", client_reference_id: uid, customer: null, metadata: { paket: "punkte_10" }, ...o } } } as never);
const leeren = async (art: Kontingentart) => store().nutzungErhoehen(uid, (await zeitraumVon(uid)).start, art, PLAENE.plus.limits[art]);
const rest = async () => (await store().nutzung(uid, PUNKTE))[KI_REST] ?? 0;

beforeEach(async () => {
  vi.unstubAllEnvs();
  vi.spyOn(console, "error").mockImplementation(() => {});
  setzeStore(speicherStore());
  await store().nutzerSichern(uid);
  await store().aboSetzen(uid, { plan: "plus" });
});

describe("Kauf", () => {
  it("schreibt je Bezahlvorgang genau einmal gut, auch wenn Webhook und Rückkehr zugleich melden", async () => {
    await Promise.all([kauf(), kauf(), kauf({}, "cs_1", "checkout.session.completed", "sync_cs_1")]);
    expect(await punkteStand(uid)).toBe(10);
    await kauf({ metadata: { paket: "punkte_25" } }, "cs_2");
    expect(await punkteStand(uid)).toBe(35);
    expect((await store().abo(uid)).plan).toBe("plus");
  });
  it("wartet bei SEPA auf das Geld", async () => {
    await kauf({ payment_status: "unpaid" });
    expect(await punkteStand(uid)).toBe(0);
    await kauf({}, "cs_1", "checkout.session.async_payment_succeeded");
    expect(await punkteStand(uid)).toBe(10);
  });
  it("lässt sich nach einem Datenbankfehler wiederholen", async () => {
    const echt = store().nutzungErhoehen.bind(store());
    const spion = vi.spyOn(store(), "nutzungErhoehen").mockImplementation(async (u, z, art, n) => {
      if (art === "guthaben") throw new Error("DB weg");
      return echt(u, z, art, n);
    });
    await expect(kauf({}, "cs_1", "checkout.session.completed", "evt_1")).rejects.toThrow("DB weg");
    spion.mockRestore();
    await kauf({}, "cs_1", "checkout.session.completed", "evt_1");
    expect(await punkteStand(uid)).toBe(10);
  });
  it("ignoriert unbekannte Pakete", async () => {
    await kauf({ metadata: { paket: "toString" } });
    await kauf({ metadata: {} });
    expect(await punkteStand(uid)).toBe(0);
  });
  it("ist ausgeschaltet, bis PUNKTE_AKTIV gesetzt ist, und live erst mit Betreiberangaben möglich", async () => {
    const frag = async (b: object) => (await checkout(new Request("http://localhost/x", { method: "POST", body: JSON.stringify({ preis: "punkte_10", ...b }) }))).status;
    expect(await frag({ zustimmung: true })).toBe(400);
    vi.stubEnv("PUNKTE_AKTIV", "1");
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_x");
    expect(punkteAktiv()).toBe(true);
    await store().kontoVerknuepfen(uid, null as never, "a@example.org");
    expect(await frag({})).toBe(400); // ohne Zustimmung
    await store().aboSetzen(uid, { plan: "free" });
    expect(await frag({ zustimmung: true })).toBe(402);
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_live_x");
    expect(punkteAktiv()).toBe(false);
  });
});

describe("Einsatz", () => {
  it("nutzt zuerst das Kontingent, dann Punkte, und gibt sie bei einem Fehler zurück", async () => {
    await kauf();
    expect((await verbrauche(uid, "training")).punkte).toBe(0);
    await store().nutzungErhoehen(uid, (await zeitraumVon(uid)).start, "training", PLAENE.plus.limits.training - 1);
    const b = await verbrauche(uid, "training");
    expect(b.punkte).toBe(1);
    expect(await punkteStand(uid)).toBe(9);
    await erstatte(uid, b);
    expect(await punkteStand(uid)).toBe(10);
    expect(await rest()).toBe(0);
    expect((await store().nutzung(uid, (await zeitraumVon(uid)).start)).training).toBe(PLAENE.plus.limits.training);
  });
  it("gibt nie mehr Punkte aus, als da sind", async () => {
    await kauf();
    await leeren("auswertung");
    const r = await Promise.allSettled(Array.from({ length: 6 }, () => verbrauche(uid, "auswertung")));
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(3);
    expect(await punkteStand(uid)).toBe(1);
    await expect(verbrauche(uid, "auswertung")).rejects.toThrow("Dein Guthaben von 1 Punkt reicht nicht, nötig sind 3.");
  });
  it("gilt auch an der Kostengrenze und rechnet dann über das Budget der Punkte ab", async () => {
    await kauf({ metadata: { paket: "punkte_25" } });
    const { start } = await zeitraumVon(uid);
    const grenze = PLAENE.plus.deckelCent * 1000;
    await store().nutzungErhoehen(uid, start, KI_KOSTEN, grenze);
    await expect(mitDeckel(uid, async () => 1)).rejects.toThrow("Nutzungsgrenze");
    expect((await verbrauche(uid, "rep")).punkte).toBe(12);
    await mitDeckel(uid, () => kostenBuchen("t", "claude-opus-5-5", cent(200)));
    expect((await store().nutzung(uid, start))[KI_KOSTEN]).toBe(grenze);
    expect(await rest()).toBeGreaterThan(90_000);
    await mitDeckel(uid, () => kostenBuchen("t", "claude-opus-5-5", cent(150))); // begonnener Vorgang läuft zu Ende
    await expect(mitDeckel(uid, async () => 1)).rejects.toThrow("Nutzungsgrenze");
    await verbrauche(uid, "training"); // Überzug von eben geht nicht zulasten neuer Punkte
    expect(await rest()).toBe(PUNKT_DECKEL_CENT * 1000);
  });
  it("bleibt nach dem Abo-Ende nutzbar, dann im vollen Umfang; nicht im Claude-Plugin", async () => {
    await kauf();
    await leeren("rep");
    await leeren("training");
    await expect(verbrauche(uid, "training", 1, { ohnePunkte: true })).rejects.toThrow("aufgebraucht");
    await store().aboSetzen(uid, { plan: "free" });
    await store().nutzungErhoehen(uid, (await zeitraumVon(uid)).start, "training", 50);
    await expect(aboSicherstellen(uid, "Die Musterlösung")).rejects.toThrow("ab dem Plan Plus");
    expect(await verbrauche(uid, "training")).toMatchObject({ plan: "plus", punkte: 1 });
    expect(await punkteStand(uid)).toBe(9);
    expect(await mitDeckel(uid, async () => 1)).toBe(1);
    await aboSicherstellen(uid, "Die Musterlösung"); // gehört zur bezahlten Korrektur
  });
});

it("Jeder Punkt bringt nach Umsatzsteuer und Zahlungsgebühr mehr ein, als er höchstens kostet", () => {
  for (const { punkte, betrag } of Object.values(PUNKTE_PAKETE)) expect((betrag / 1.19 - betrag * 0.022 - 25) / punkte).toBeGreaterThan(PUNKT_DECKEL_CENT);
  expect(PUNKTE_PREIS.auswertung! + PUNKTE_PREIS.eigen!).toBe(10);
});
