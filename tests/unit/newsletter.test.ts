import { beforeEach, describe, expect, it, vi } from "vitest";

let sitzung: string | null = null;
let admin = false;
vi.mock("@/lib/sitzung", () => ({ aktuelleNutzerId: async () => sitzung }));
vi.mock("@/lib/admin", () => ({ istAdmin: async () => admin }));

import { GET as liste } from "@/app/api/admin/newsletter/route";
import { POST as abmelden } from "@/app/api/newsletter/abmelden/route";
import { GET, POST } from "@/app/api/newsletter/route";
import { setzeStore, store } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";

const uid = "00000000-0000-4000-8000-0000000000c1";
const setze = (aktiv: unknown) => POST(new Request("http://localhost/api/newsletter", { method: "POST", body: JSON.stringify({ aktiv }) }));
const aktiv = async () => (await (await GET()).json()).aktiv;

describe("Newsletter-Einwilligung", () => {
  beforeEach(async () => {
    setzeStore(speicherStore());
    sitzung = uid;
    admin = false;
    await store().nutzerSichern(uid);
  });

  it("geht nur mit bestätigtem Konto und nie von selbst", async () => {
    expect((await setze(true)).status).toBe(401);
    await store().kontoVerknuepfen(uid, null, "a@example.org");
    expect(await aktiv()).toBe(false);
    expect((await setze("ja")).status).toBe(400);
    expect((await setze(true)).status).toBe(200);
    expect(await aktiv()).toBe(true);
  });

  it("behält den Nachweis bei erneutem Klick und meldet per Link ohne Anmeldung ab", async () => {
    await store().kontoVerknuepfen(uid, null, "a@example.org");
    await setze(true);
    const [vorher] = await store().newsletterListe();
    await setze(true);
    expect(await store().newsletterListe()).toEqual([vorher]);
    sitzung = null;
    const link = (t: string) => abmelden(new Request(`http://localhost/api/newsletter/abmelden?t=${t}`, { method: "POST" }));
    expect((await link("kaputt")).status).toBe(400);
    expect((await link(crypto.randomUUID())).status).toBe(200);
    expect(await store().newsletterListe()).toHaveLength(1);
    expect((await link(vorher.token)).status).toBe(200);
    expect(await store().newsletterListe()).toHaveLength(0);
  });

  it("gibt die Liste nur dem Betreiber und entschärft Formeln", async () => {
    await store().kontoVerknuepfen(uid, null, "=cmd@example.org");
    await setze(true);
    expect((await liste()).status).toBe(403);
    admin = true;
    const csv = await (await liste()).text();
    expect(csv).toContain(`"'=cmd@example.org"`);
    expect(csv).toMatch(/newsletter\/abmelden\?t=[0-9a-f-]{36}/);
  });
});
