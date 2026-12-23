import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { setzeStore, store } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";
import { LoginFehler, loginSicherstellen, verbrauche } from "@/lib/kontingent";
import { POST as ocrPost } from "@/app/api/ocr/route";
import { vi } from "vitest";
vi.mock("@/lib/nutzer", () => ({ nutzerId: async () => "00000000-0000-4000-8000-0000000000a9" }));
import { fehlerAntwort } from "@/lib/llm/route-helfer";

const uid = "00000000-0000-4000-8000-0000000000a1";

describe("Login-Pflicht für KI-Funktionen", () => {
  beforeEach(() => {
    setzeStore(speicherStore());
    process.env.LOGIN_PFLICHT = "1";
  });
  afterEach(() => {
    delete process.env.LOGIN_PFLICHT;
  });

  it("verweigert anonyme Nutzung mit 401 und login-Flag", async () => {
    await store().nutzerSichern(uid);
    const e = await verbrauche(uid, "auswertung").catch((x) => x);
    expect(e).toBeInstanceOf(LoginFehler);
    const r = fehlerAntwort(e);
    expect(r.status).toBe(401);
    expect(await r.json()).toMatchObject({ login: true });
    expect((await store().nutzung(uid, new Date().toISOString().slice(0, 7))).auswertung ?? 0).toBe(0);
  });

  it("erlaubt angemeldete Nutzung", async () => {
    await store().nutzerSichern(uid);
    await store().kontoVerknuepfen(uid, null, "test@example.org");
    await expect(verbrauche(uid, "auswertung")).resolves.toMatchObject({ verbraucht: 1 });
  });

  it("ist ohne Schalter außerhalb von Vercel aus", async () => {
    delete process.env.LOGIN_PFLICHT;
    const vercel = process.env.VERCEL;
    delete process.env.VERCEL;
    await store().nutzerSichern(uid);
    await expect(verbrauche(uid, "auswertung")).resolves.toMatchObject({ verbraucht: 1 });
    if (vercel) process.env.VERCEL = vercel;
  });

  it("Upload (OCR) ohne Konto: 401 mit login-Flag, bevor die Datei gelesen wird", async () => {
    process.env.ANTHROPIC_API_KEY ??= "test";
    await expect(loginSicherstellen("00000000-0000-4000-8000-0000000000a9")).rejects.toBeInstanceOf(LoginFehler);
    const fd = new FormData();
    fd.append("datei", new File(["Sachverhalt"], "a.txt", { type: "text/plain" }));
    const r = await ocrPost(new Request("http://localhost/api/ocr", { method: "POST", body: fd }));
    expect(r.status).toBe(401);
    expect(await r.json()).toMatchObject({ login: true });
  });
});
