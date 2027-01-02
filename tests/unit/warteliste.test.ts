import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (n: string) => (jar.has(n) ? { value: jar.get(n) } : undefined), set: (n: string, v: string) => void jar.set(n, v), delete: (n: string) => void jar.delete(n) }),
  headers: async () => new Headers(),
}));
let admin = false;
vi.mock("@/lib/admin", () => ({ istAdmin: async () => admin }));

import { GET as liste, POST as nachsenden } from "@/app/api/admin/warteliste/route";
import { POST as checkout } from "@/app/api/stripe/checkout/route";
import { DELETE, POST, PUT } from "@/app/api/warteliste/route";
import { GET as bestaetigen } from "@/app/auth/bestaetigen/route";
import { anmeldungAbschliessen, linkSenden } from "@/lib/auth";
import { BETREIBER } from "@/lib/betreiber";
import { setzeStore, store } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";
import { phaseAm, START } from "@/lib/start";

const TAG = 864e5;
let mails: { to: string[]; subject: string; text: string; html: string }[] = [];
let ip = 0;
const eintragen = (email: unknown) => POST(new Request("http://localhost/api/warteliste", { method: "POST", headers: { "x-forwarded-for": `10.0.0.${++ip}` }, body: JSON.stringify({ email }) }));
const link = (t: string) => new Request(`http://localhost/api/warteliste?t=${t}`, { method: "PUT" });
const token = () => mails.at(-1)!.text.match(/bestaetigen\?t=([0-9a-f-]{36})/)![1];
const am = (t: number) => (vi.isFakeTimers() ? vi.setSystemTime(t) : vi.useFakeTimers({ now: t, toFake: ["Date"] }));

beforeEach(() => {
  jar.clear();
  mails = [];
  admin = false;
  setzeStore(speicherStore());
  vi.stubEnv("WARTELISTE", "");
  vi.stubEnv("RESEND_API_KEY", "test");
  vi.stubGlobal("fetch", async (_u: string, o: { body: string }) => (mails.push(JSON.parse(o.body)), new Response("{}")));
  am(START - 10 * TAG);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Phasen", () => {
  it("öffnet am 31. Januar für die Warteliste und am 1. Februar für alle (deutsche Zeit)", () => {
    expect(phaseAm(Date.parse("2027-01-30T22:59:59Z"))).toBe("warteliste");
    expect(phaseAm(Date.parse("2027-01-30T23:00:00Z"))).toBe("frueh");
    expect(phaseAm(Date.parse("2027-01-31T23:00:00Z"))).toBe("offen");
  });
});

describe("Warteliste", () => {
  it("zählt erst nach der Bestätigung und meldet per Link wieder ab", async () => {
    expect((await eintragen("kaputt")).status).toBe(400);
    expect((await eintragen("Lea@Example.org ")).status).toBe(200);
    expect(mails[0].to).toEqual(["lea@example.org"]);
    expect(await store().wartelisteListe()).toHaveLength(0);
    const t = token();
    expect((await PUT(link(t))).status).toBe(200);
    expect((await PUT(link(t))).status).toBe(200); // zweiter Klick stört nicht
    expect(await store().wartelisteListe()).toHaveLength(1);
    expect((await DELETE(link(t))).status).toBe(200);
    expect(await store().wartelisteListe()).toHaveLength(0);
    expect((await PUT(link(t))).status).toBe(404);
    expect((await PUT(link("x"))).status).toBe(400);
  });

  it("meldet dem Betreiber jede neue Bestätigung einmal, ohne die Adresse", async () => {
    const hinweise = () => mails.filter((m) => m.to[0] === BETREIBER.email);
    await eintragen("neu@example.org");
    const t = token();
    expect(hinweise()).toHaveLength(0);
    await PUT(link(t));
    await PUT(link(t));
    expect(hinweise()).toHaveLength(1);
    expect(hinweise()[0].subject).toContain("(1 insgesamt)");
    expect(JSON.stringify(hinweise()[0])).not.toContain("neu@example.org");
  });

  it("bestätigt auch, wenn der Hinweis an den Betreiber scheitert", async () => {
    await eintragen("d@example.org");
    const t = token();
    vi.stubGlobal("fetch", async () => { throw new Error("aus"); });
    expect((await PUT(link(t))).status).toBe(200);
    expect(await store().wartelisteListe()).toHaveLength(1);
  });

  it("antwortet bei bekannten Adressen gleich", async () => {
    const a = await (await eintragen("a@example.org")).json();
    await PUT(link(token()));
    expect(await (await eintragen("a@example.org")).json()).toEqual(a);
    expect(mails.at(-1)!.subject).toMatch(/schon/);
  });

  it("begrenzt Mails je Adresse", async () => {
    for (let i = 0; i < 3; i++) expect((await eintragen("viel@example.org")).status).toBe(200);
    expect((await eintragen("viel@example.org")).status).toBe(429);
  });

  it("merkt Einträge ohne Mailversand vor und sendet die Bestätigung später nach", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    expect(await (await eintragen("b@example.org")).json()).toEqual({ ok: true, mail: false });
    expect((await nachsenden()).status).toBe(403);
    admin = true;
    expect((await nachsenden()).status).toBe(503);
    vi.stubEnv("RESEND_API_KEY", "test");
    expect(await (await nachsenden()).json()).toEqual({ gesendet: 1, offen: 0 });
    expect(await (await nachsenden()).json()).toEqual({ gesendet: 0, offen: 0 });
    expect(mails).toHaveLength(1);
    expect((await PUT(link(token()))).status).toBe(200);
  });

  it("gibt die Liste nur dem Betreiber", async () => {
    await eintragen("c@example.org");
    await PUT(link(token()));
    expect((await liste()).status).toBe(403);
    admin = true;
    expect(await (await liste()).text()).toMatch(/c@example\.org.*warteliste\/abmelden\?t=/);
  });
});

describe("Neue Konten vor dem Start", () => {
  it("sperrt sie auf jedem Weg, bestehende Konten kommen weiter rein", async () => {
    await expect(linkSenden("neu@example.org", "http://localhost", "/")).rejects.toThrow(/ab dem 1\. Februar/);
    await expect(anmeldungAbschliessen("g1", "neu@example.org")).rejects.toThrow(/Warteliste/); // z. B. Google
    expect(await store().kontoPerEmail("neu@example.org")).toBeNull();
    const id = crypto.randomUUID();
    await store().nutzerSichern(id);
    await store().kontoVerknuepfen(id, null, "alt@example.org");
    expect(await anmeldungAbschliessen(null, "alt@example.org")).toBe(id);
    const r = await checkout(new Request("http://localhost/api/stripe/checkout", { method: "POST", body: JSON.stringify({ preis: "plus_monat", zustimmung: true }) }));
    expect(r.status).toBe(403);
  });

  it("führt eine gesperrte Anmeldung zur Warteliste", async () => {
    vi.stubEnv("WARTELISTE", "0");
    const { devLink } = await linkSenden("spaet@example.org", "http://localhost", "/");
    vi.stubEnv("WARTELISTE", "");
    const r = await bestaetigen(new Request(devLink!));
    expect(r.headers.get("location")).toMatch(/\/registrieren\?fehler=warteliste$/);
  });

  it("lässt am Vortag nur bestätigte Adressen der Warteliste zu, danach alle", async () => {
    await eintragen("dabei@example.org");
    await PUT(link(token()));
    await eintragen("unbestaetigt@example.org");
    am(START - TAG / 2);
    await expect(anmeldungAbschliessen("a", "Dabei@example.org")).resolves.toBeTruthy();
    jar.clear();
    await expect(anmeldungAbschliessen("b", "unbestaetigt@example.org")).rejects.toThrow(/nur Adressen von der Warteliste/);
    am(START);
    await expect(anmeldungAbschliessen("b", "unbestaetigt@example.org")).resolves.toBeTruthy();
  });
});
