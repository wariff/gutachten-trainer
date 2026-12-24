import { beforeEach, describe, expect, it, vi } from "vitest";
import { setzeStore, store } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";
import { zeitraumVon } from "@/lib/kontingent";
import { PLAENE } from "@/lib/plaene";

const uid = "00000000-0000-4000-8000-0000000000b1";
vi.mock("@/lib/nutzer", () => ({ nutzerId: async () => uid }));
vi.mock("@/lib/llm/dienste", () => ({
  analysiere: async () => { throw new Error("KI nicht erreichbar"); },
  werteAus: async () => { throw new Error("KI nicht erreichbar"); },
}));
import { POST as analyse } from "@/app/api/analyse/route";
import { POST as korrektur } from "@/app/api/korrektur/route";

const text = "A bietet B sein Fahrrad für 100 Euro an. B nimmt das Angebot sofort an und verlangt nun die Übergabe des Fahrrads.";
const anfrage = (body: unknown) => new Request("http://localhost/api", { method: "POST", body: JSON.stringify(body) });
const routen = [
  { art: "training", post: analyse, body: { sachverhalt: text, fallfrage: "Hat B Anspruch auf Übergabe?" } },
  { art: "auswertung", post: korrektur, body: { eigenerSachverhalt: text, eigeneFallfrage: "Hat B Anspruch auf Übergabe?", loesung: text } },
] as const;

describe.each(routen)("Monatskontingent im Free-Plan: $art", ({ art, post, body }) => {
  const limit = PLAENE.free.limits[art];
  const genutzt = async () => (await store().nutzung(uid, (await zeitraumVon(uid)).start))[art] ?? 0;
  beforeEach(async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    process.env.ANTHROPIC_API_KEY ??= "test";
    setzeStore(speicherStore());
    await store().nutzerSichern(uid);
  });

  it("bleibt nach Erreichen des Limits gesperrt", async () => {
    await store().nutzungErhoehen(uid, (await zeitraumVon(uid)).start, art, limit);
    for (let i = 0; i < 2; i++) expect((await post(anfrage(body))).status).toBe(402);
    expect(await genutzt()).toBe(limit);
  });

  it("wird bei fehlgeschlagener Verarbeitung erstattet", async () => {
    expect((await post(anfrage(body))).status).toBe(502);
    expect(await genutzt()).toBe(0);
  });
});
