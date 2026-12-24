import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/erklaerung/route";
import { setzeStore, store } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";
import { agb, alsText, WIDERRUFSBELEHRUNG } from "@/lib/rechtstexte";
import { ereignisVerarbeiten } from "@/lib/stripe";
import { PUNKTE_ZUSTIMMUNG } from "@/lib/zustimmung";

const uid = "00000000-0000-4000-8000-0000000000e1";
let ip = 0;
const senden = (b: object) => POST(new Request("http://localhost/api/erklaerung", { method: "POST", headers: { "x-forwarded-for": `10.0.0.${++ip}` }, body: JSON.stringify(b) }));
const basis = { art: "widerruf", name: "Kim Muster", email: "Kim@Example.org", vertrag: "Punkte" };
const mails: { to: string[]; subject: string; text: string }[] = [];

beforeEach(() => {
  vi.unstubAllEnvs();
  vi.spyOn(console, "error").mockImplementation(() => {});
  setzeStore(speicherStore());
  mails.length = 0;
  vi.stubGlobal("fetch", async (_: string, o: { body: string }) => (mails.push(JSON.parse(o.body)), new Response("{}")));
});

describe("Widerruf und Kündigung online", () => {
  it("speichert den Widerruf und bestätigt Inhalt, Datum und Uhrzeit", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    const r = await senden({ ...basis, bestellt: "2026-12-20" });
    const d = await r.json();
    expect(r.status).toBe(200);
    expect(d.mail).toBe(true);
    for (const t of ["Hiermit widerrufe ich den Vertrag: Punkte.", "Kim Muster", "kim@example.org", "2026-12-20", " Uhr"]) expect(d.text).toContain(t);
    expect(mails[0]).toMatchObject({ to: ["kim@example.org"], text: d.text });
    expect(await store().erklaerungen()).toHaveLength(1);
  });
  it("geht auch ohne Mailversand und nimmt die Kündigung zum frühestmöglichen Zeitpunkt an", async () => {
    const d = await (await senden({ ...basis, art: "kuendigung", vertrag: "Abo Plus" })).json();
    expect(d.mail).toBe(false);
    expect(d.text).toContain("Ordentliche Kündigung");
    expect(d.text).toContain("zum frühestmöglichen Zeitpunkt");
  });
  it("lehnt unvollständige Angaben ab und entfernt Zeilenumbrüche", async () => {
    for (const b of [{ name: "" }, { email: "x" }, { vertrag: "Haus" }, { art: "x" }, { art: "kuendigung", vertrag: "Abo Plus", kuendigungsart: "ausserordentlich" }]) expect((await senden({ ...basis, ...b })).status).toBe(400);
    expect(await store().erklaerungen()).toHaveLength(0);
    await senden({ ...basis, name: "Kim\nBcc: a" });
    expect((await store().erklaerungen())[0].name).toBe("Kim Bcc: a");
  });
});

it("Punktekauf: Vertragsbestätigung geht einmal raus, mit Zustimmung, Belehrung und AGB", async () => {
  vi.stubEnv("RESEND_API_KEY", "re_test");
  await store().nutzerSichern(uid);
  const kauf = (id: string) => ereignisVerarbeiten({ id, type: "checkout.session.completed", data: { object: { id: "cs_9", mode: "payment", payment_status: "paid", created: 1798000000, amount_total: 499, client_reference_id: uid, customer: null, customer_details: { email: "a@example.org" }, metadata: { paket: "punkte_10" } } } } as never);
  await Promise.all([kauf("evt_1"), kauf("sync_1")]);
  expect(mails).toHaveLength(1);
  for (const t of ["10 Punkte", "4,99", PUNKTE_ZUSTIMMUNG, alsText(WIDERRUFSBELEHRUNG), "MUSTER-WIDERRUFSFORMULAR", "Punkte haben kein Ablaufdatum"]) expect(mails[0].text).toContain(t);
});

it("AGB: Nummern laufen durch, Punkte stehen nur bei aktivem Verkauf drin, Jahresabo verlängert sich nur unbefristet", () => {
  for (const mit of [true, false]) {
    const t = agb(mit);
    expect(t.map((a) => a.titel.split(" ")[1])).toEqual(t.map((_, i) => String(i + 1)));
    expect(alsText(t).includes("Einmalkauf ist kein Abo")).toBe(mit);
    expect(alsText(t)).toContain("verlängern sie sich auf unbestimmte Zeit");
    expect(alsText(t)).not.toMatch(/[—–]/);
  }
});
