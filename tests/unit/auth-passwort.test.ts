import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const calls: { fn: string; args: unknown }[] = [];
let anmeldeFehler: { code?: string; status?: number; message: string } | null = null;
let otpFehler: { code?: string; message: string } | null = null;
let signUpIdentities: unknown[] = [{ id: "x" }];

vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn((_url: string, _key: string, opt: { auth: { storage?: { setItem: (k: string, v: string) => void; getItem: (k: string) => string | null } } }) => ({
    auth: {
      signUp: async (a: unknown) => (calls.push({ fn: "signUp", args: a }), { data: { user: { id: "u1", identities: signUpIdentities } }, error: null }),
      signInWithOtp: async (a: unknown) => (calls.push({ fn: "otp", args: a }), { error: otpFehler }),
      signInWithPassword: async (a: unknown) => (calls.push({ fn: "signIn", args: a }), anmeldeFehler ? { data: {}, error: anmeldeFehler } : { data: { user: { id: "auth-1", email: "A@Example.org" } }, error: null }),
      resetPasswordForEmail: async (e: string, o: unknown) => (calls.push({ fn: "reset", args: [e, o] }), { error: null }),
      admin: { updateUserById: async (id: string, a: unknown) => (calls.push({ fn: "update", args: [id, a] }), { error: null }) },
      signInWithOAuth: async (a: { options: { redirectTo: string } }) => {
        opt.auth.storage!.setItem("gt-code-verifier", "VERIFIER-123");
        calls.push({ fn: "oauth", args: a });
        return { data: { url: "https://accounts.google.com/o/oauth2/auth?x=1" }, error: null };
      },
      exchangeCodeForSession: async (code: string) => {
        calls.push({ fn: "exchange", args: [code, opt.auth.storage!.getItem("gt-code-verifier")] });
        return opt.auth.storage!.getItem("gt-code-verifier") === "VERIFIER-123" ? { data: { user: { id: "g1", email: "g@gmail.com" } }, error: null } : { data: {}, error: { message: "bad" } };
      },
    },
  })),
}));

import { googleAbschliessen, googleStart, linkSenden, passwortAnmelden, passwortFehler, passwortSetzen, registrieren, sichererPfad } from "@/lib/auth";

beforeEach(() => {
  calls.length = 0;
  anmeldeFehler = null;
  otpFehler = null;
  signUpIdentities = [{ id: "x" }];
  process.env.SUPABASE_URL = "https://abc.supabase.co";
  process.env.SUPABASE_ANON_KEY = "anon";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "service";
});
afterEach(() => {
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_ANON_KEY;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
});

describe("Passwortregeln", () => {
  it("verlangt 8–72 Zeichen ohne Rand-Leerzeichen", () => {
    expect(passwortFehler("kurz")).toMatch(/mindestens 8/);
    expect(passwortFehler("x".repeat(73))).toMatch(/höchstens 72/);
    expect(passwortFehler(" abcdefgh")).toMatch(/Leerzeichen/);
    expect(passwortFehler("gutes-Passwort1")).toBeNull();
  });
  it("Rücksprung zur Passwort-Seite ist ein erlaubter Pfad", () => {
    expect(sichererPfad("/einstellungen?passwort=neu")).toBe("/einstellungen?passwort=neu");
    expect(sichererPfad("//evil.com")).toBe("/einstellungen");
    expect(sichererPfad("/anmelden?weiter=%2F")).toBe("/einstellungen");
  });
});

describe("Passwort-Ablauf", () => {
  it("Registrierung schickt Bestätigung; bestehende Adresse bekommt stattdessen Passwort-Mail", async () => {
    await registrieren("neu@example.org", "gutes-Passwort1", "https://gutachten-trainer.de", "/faelle");
    expect(calls.map((c) => c.fn)).toEqual(["signUp"]);
    expect(JSON.stringify(calls[0].args)).toContain("auth/bestaetigen?weiter=%2Ffaelle");
    calls.length = 0;
    signUpIdentities = [];
    await registrieren("alt@example.org", "gutes-Passwort1", "https://gutachten-trainer.de", "/faelle");
    expect(calls.map((c) => c.fn)).toEqual(["signUp", "reset"]);
    expect(JSON.stringify(calls[1].args)).toContain(encodeURIComponent("/einstellungen?passwort=neu"));
  });
  it("lehnt zu kurze Passwörter vor Supabase ab", async () => {
    await expect(registrieren("a@example.org", "kurz", "https://x.de", "/")).rejects.toThrow(/mindestens 8/);
    expect(calls).toHaveLength(0);
  });
  it("Anmeldung: Erfolg, falsches Passwort, unbestätigte Adresse", async () => {
    expect(await passwortAnmelden("a@example.org", "pw")).toEqual({ authId: "auth-1", email: "a@example.org" });
    anmeldeFehler = { code: "invalid_credentials", status: 400, message: "Invalid login credentials" };
    await expect(passwortAnmelden("a@example.org", "pw")).rejects.toMatchObject({ status: 401, message: "E-Mail oder Passwort stimmt nicht." });
    anmeldeFehler = { code: "email_not_confirmed", status: 400, message: "Email not confirmed" };
    await expect(passwortAnmelden("a@example.org", "pw")).rejects.toMatchObject({ status: 403 });
  });
  it("Passwort setzen nutzt die Admin-Schnittstelle für das eigene Konto", async () => {
    await passwortSetzen("auth-1", "gutes-Passwort1");
    expect(calls).toEqual([{ fn: "update", args: ["auth-1", { password: "gutes-Passwort1" }] }]);
  });
});

describe("Google (PKCE)", () => {
  it("gibt Google-Adresse + Prüfwert zurück; nur mit passendem Prüfwert klappt der Tausch", async () => {
    const s = await googleStart("https://gutachten-trainer.de", "/faelle");
    expect(s).toEqual({ url: expect.stringContaining("accounts.google.com"), verifier: "VERIFIER-123" });
    expect(JSON.stringify(calls[0].args)).toContain("https://gutachten-trainer.de/auth/callback?weiter=%2Ffaelle");
    expect(await googleAbschliessen("code-1", s.verifier)).toEqual({ authId: "g1", email: "g@gmail.com" });
    expect(await googleAbschliessen("code-1", "falsch")).toBeNull();
    expect(await googleAbschliessen("code-1", "")).toBeNull();
  });
});

describe("Anmeldelink: Anmelden legt kein Konto an, Registrieren schon", () => {
  const anlegen = () => (calls.at(-1)!.args as { options: { shouldCreateUser: boolean } }).options.shouldCreateUser;
  it("unterscheidet beide Fälle und verrät nicht, ob es das Konto gibt", async () => {
    await linkSenden("a@example.org", "https://x.de", "/faelle");
    expect(anlegen()).toBe(true);
    otpFehler = { code: "otp_disabled", message: "Signups not allowed for otp" };
    expect(await linkSenden("a@example.org", "https://x.de", "/faelle", true)).toEqual({});
    expect(anlegen()).toBe(false);
    await expect(linkSenden("a@example.org", "https://x.de", "/faelle")).rejects.toThrow();
  });
  it("meldet echte Versandfehler auch beim Anmelden", async () => {
    otpFehler = { code: "unexpected_failure", message: "Error sending magic link email" };
    await expect(linkSenden("a@example.org", "https://x.de", "/", true)).rejects.toThrow(/Error sending/);
    otpFehler = { code: "over_email_send_rate_limit", message: "For security purposes, you can only request this after 40 seconds." };
    await expect(linkSenden("a@example.org", "https://x.de", "/", true)).rejects.toMatchObject({ status: 429 });
  });
  it("führt nach dem Login nie auf die Registrierung zurück", () => expect(sichererPfad("/registrieren?weiter=%2F")).toBe("/einstellungen"));
});
