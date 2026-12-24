import { createClient } from "@supabase/supabase-js";
import { kontoZaehlen } from "./besucher";
import { store } from "./db";
import { istEmail } from "./email";
import { env } from "./env";
import { domainBeitritt } from "./campus";
import { oeffne, versiegle } from "./llm/token";
import { aktuelleNutzerId, sitzungStarten } from "./sitzung";
import { NOCH_ZU, NUR_WARTELISTE, phase } from "./start";
import { neuesKontoErlaubt } from "./warteliste";

/**
 * Login per E-Mail-Link.
 * - "supabase": Supabase Auth verschickt den Link (E-Mail-Vorlage nutzt token_hash, siehe docs/login.md).
 * - "dev": ohne Supabase und nicht in Produktion – der Link wird direkt zurückgegeben (nur Entwicklung/Tests).
 */
export function authModus(): "supabase" | "dev" | "aus" {
  if (env.supabaseUrl() && env.supabaseAnon()) return "supabase";
  if (process.env.NODE_ENV !== "production" || process.env.AUTH_DEV_LINKS === "1") return "dev";
  return "aus";
}

export { istEmail };

/** Nur relative Pfade als Rücksprungziel (keine offenen Weiterleitungen); nie zurück auf die Anmeldeseite selbst. */
export const sichererPfad = (p: string | null | undefined) => (p && /^\/(?!\/)[\w\-/?=&%.]*$/.test(p) && !/^\/(?:anmelden|registrieren)(?:[/?]|$)/.test(p) ? p : "/einstellungen");

const anon = () => createClient(env.supabaseUrl()!, env.supabaseAnon()!, { auth: { persistSession: false, autoRefreshToken: false } });

/**
 * `nurBestehend` (Anmelden): legt kein neues Konto an. Ohne Konto geht keine Mail raus, die Antwort bleibt aber gleich,
 * damit niemand ausprobieren kann, wer ein Konto hat.
 */
export async function linkSenden(email: string, basisUrl: string, weiter: string, nurBestehend = false): Promise<{ devLink?: string }> {
  if (!nurBestehend) await neuesKontoSicherstellen(email);
  const m = authModus();
  const ziel = `${basisUrl}/auth/bestaetigen?weiter=${encodeURIComponent(sichererPfad(weiter))}`;
  if (m === "supabase") {
    const { error } = await anon().auth.signInWithOtp({ email, options: { emailRedirectTo: ziel, shouldCreateUser: !nurBestehend } });
    if (error && !(nurBestehend && error.code === "otp_disabled")) {
      if (/rate|security purposes/i.test(error.message)) throw new AuthFehler("Bitte warte eine Minute, bevor du die nächste Mail anforderst.", 429);
      throw new Error(error.message);
    }
    return {};
  }
  if (m === "dev") {
    if (nurBestehend && !(await store().kontoPerEmail(email))) return {};
    const token = versiegle({ email: email.toLowerCase(), ablauf: Date.now() + 15 * 60_000 });
    const link = `${ziel}&dev=${encodeURIComponent(token)}`;
    console.info(`[Login-Link für ${email}] ${link}`);
    return { devLink: link };
  }
  throw new Error("Login ist noch nicht eingerichtet.");
}

/** Link-Parameter prüfen → { authId, email } oder null. */
export async function linkPruefen(p: URLSearchParams): Promise<{ authId: string | null; email: string } | null> {
  const m = authModus();
  if (m === "supabase") {
    const tokenHash = p.get("token_hash");
    if (!tokenHash) return null;
    const { data, error } = await anon().auth.verifyOtp({ token_hash: tokenHash, type: (p.get("type") as "email" | "magiclink") || "email" });
    if (error || !data.user?.email) return null;
    return { authId: data.user.id, email: data.user.email.toLowerCase() };
  }
  if (m === "dev") {
    const t = p.get("dev");
    const d = t ? oeffne<{ email: string; ablauf: number }>(t) : null;
    return d && d.ablauf > Date.now() ? { authId: null, email: d.email } : null;
  }
  return null;
}

/**
 * Standard-Mail von Supabase (ohne eigene Vorlage): Der Link landet mit #access_token im Browser.
 * Die Seite schickt das Token hierher; Supabase bestätigt, zu wem es gehört.
 */
export async function zugriffstokenPruefen(accessToken: string): Promise<{ authId: string; email: string } | null> {
  if (authModus() !== "supabase" || !accessToken) return null;
  // Signatur über die öffentlichen Schlüssel (JWKS) des Projekts prüfen; Ablaufzeit wird mitgeprüft.
  const { data, error } = await anon().auth.getClaims(accessToken);
  const c = data?.claims as { sub?: string; email?: string; aud?: string | string[] } | undefined;
  if (error || !c?.sub || !c.email) return null;
  return { authId: c.sub, email: c.email.toLowerCase() };
}

/** Vor dem Start wirft das KontoGesperrt, außer am Vortag für Adressen von der Warteliste. */
async function neuesKontoSicherstellen(email: string) {
  if (!(await neuesKontoErlaubt(email))) throw new KontoGesperrt();
}

/**
 * Anmeldung abschließen: Gibt es schon ein Konto mit dieser E-Mail, wechselt die Sitzung dorthin.
 * Sonst wird die aktuelle (anonyme) Kennung zum Konto – Lernstand und Abo bleiben erhalten.
 */
export async function anmeldungAbschliessen(authId: string | null, email: string): Promise<string> {
  const s = store();
  const vorhanden = await s.kontoPerEmail(email);
  let userId: string;
  if (vorhanden) {
    userId = vorhanden.userId;
    if (authId && !vorhanden.authId) await s.kontoVerknuepfen(userId, authId, email);
  } else {
    await neuesKontoSicherstellen(email); // letzte Schranke für alle Wege, auch Google
    // Nur eine anonyme Sitzung wird zum Konto. Gehört die Sitzung schon zu einem anderen Konto,
    // bekommt die neue Adresse ein eigenes – sonst würde sie das fremde Konto (samt Abo) übernehmen.
    const aktuell = await aktuelleNutzerId();
    const frei = aktuell && !(await s.konto(aktuell)).email;
    userId = frei ? aktuell : crypto.randomUUID();
    await s.nutzerSichern(userId);
    await s.kontoVerknuepfen(userId, authId, email);
    await kontoZaehlen();
  }
  await sitzungStarten(userId); // neues Token nach Login (Session-Fixation vermeiden)
  await domainBeitritt(userId, email);
  return userId;
}

/* ---------------- Passwort ---------------- */

export const PASSWORT_MIN = 8;
/** Fehlermeldung oder null. Obergrenze 72 Zeichen (bcrypt). */
export function passwortFehler(p: string): string | null {
  if (p.length < PASSWORT_MIN) return `Das Passwort braucht mindestens ${PASSWORT_MIN} Zeichen.`;
  if (p.length > 72) return "Das Passwort darf höchstens 72 Zeichen haben.";
  if (/^\s|\s$/.test(p)) return "Das Passwort darf nicht mit Leerzeichen beginnen oder enden.";
  return null;
}

export const NEUES_PASSWORT_ZIEL = "/einstellungen?passwort=neu";
const bestaetigenUrl = (basisUrl: string, weiter: string) => `${basisUrl}/auth/bestaetigen?weiter=${encodeURIComponent(sichererPfad(weiter))}`;

const nurSupabase = () => {
  if (authModus() !== "supabase") throw new AuthFehler("Diese Anmeldeart ist hier nicht eingerichtet.", 503);
};

export class AuthFehler extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

/** Neue Konten sind noch nicht möglich (Warteliste). */
export class KontoGesperrt extends AuthFehler {
  constructor() {
    super(phase() === "frueh" ? NUR_WARTELISTE : NOCH_ZU, 403);
  }
}

/** Für Weiterleitungen: führt gesperrte neue Konten zur Warteliste statt in einen Fehler. */
export async function anmeldungOderWarteliste(authId: string | null, email: string): Promise<boolean> {
  try {
    await anmeldungAbschliessen(authId, email);
    return true;
  } catch (e) {
    if (e instanceof KontoGesperrt) return false;
    throw e;
  }
}

/**
 * Registrierung mit Passwort. Die Adresse muss per Mail bestätigt werden (sonst könnte jemand
 * mit fremder Adresse ein bestehendes Konto übernehmen). Gibt es die Adresse schon, bekommt sie
 * stattdessen eine Mail zum Festlegen des Passworts – die Antwort ist in beiden Fällen gleich,
 * damit man nicht ausprobieren kann, wer ein Konto hat.
 */
export async function registrieren(email: string, passwort: string, basisUrl: string, weiter: string) {
  nurSupabase();
  await neuesKontoSicherstellen(email);
  const f = passwortFehler(passwort);
  if (f) throw new AuthFehler(f);
  const { data, error } = await anon().auth.signUp({ email, password: passwort, options: { emailRedirectTo: bestaetigenUrl(basisUrl, weiter) } });
  if (error) {
    if (/weak|pwned|leaked/i.test(error.message)) throw new AuthFehler("Dieses Passwort ist zu unsicher. Bitte wähle ein anderes.");
    throw new Error(error.message);
  }
  if (data.user && !data.user.identities?.length) await passwortVergessen(email, basisUrl);
}

export async function passwortAnmelden(email: string, passwort: string): Promise<{ authId: string; email: string }> {
  nurSupabase();
  const { data, error } = await anon().auth.signInWithPassword({ email, password: passwort });
  if (error) {
    if (error.code === "email_not_confirmed") throw new AuthFehler("Bitte bestätige zuerst deine E-Mail-Adresse über den Link in unserer Mail.", 403);
    if (error.code === "invalid_credentials" || error.status === 400) throw new AuthFehler("E-Mail oder Passwort stimmt nicht.", 401);
    throw new Error(error.message);
  }
  if (!data.user?.email) throw new AuthFehler("Anmeldung fehlgeschlagen.", 401);
  return { authId: data.user.id, email: data.user.email.toLowerCase() };
}

/** Mail mit Link zum (Neu-)Festlegen des Passworts. Der Link meldet an und führt in die Einstellungen. */
export async function passwortVergessen(email: string, basisUrl: string) {
  nurSupabase();
  const { error } = await anon().auth.resetPasswordForEmail(email, { redirectTo: bestaetigenUrl(basisUrl, NEUES_PASSWORT_ZIEL) });
  if (error && !/rate|security purposes/i.test(error.message)) throw new Error(error.message);
  if (error) throw new AuthFehler("Bitte warte eine Minute, bevor du die nächste Mail anforderst.", 429);
}

/** Passwort für das angemeldete Konto setzen (Sitzung ist der Nachweis). */
export async function passwortSetzen(authId: string, passwort: string) {
  nurSupabase();
  const f = passwortFehler(passwort);
  if (f) throw new AuthFehler(f);
  const key = env.supabaseService();
  if (!key) throw new AuthFehler("Passwort kann gerade nicht gespeichert werden.", 503);
  const admin = createClient(env.supabaseUrl()!, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await admin.auth.admin.updateUserById(authId, { password: passwort });
  if (error) {
    if (/weak|pwned|leaked/i.test(error.message)) throw new AuthFehler("Dieses Passwort ist zu unsicher. Bitte wähle ein anderes.");
    throw new Error(error.message);
  }
}

/* ---------------- Google (OAuth mit PKCE) ---------------- */

const SPEICHER = "gt";
const VERIFIER = `${SPEICHER}-code-verifier`;
export const PKCE_COOKIE = "gt_pkce";

/** Supabase-Client, dessen „Speicher“ nur in dieser Anfrage lebt (für den PKCE-Prüfwert). */
function pkceClient(start: Record<string, string> = {}) {
  const daten = new Map(Object.entries(start));
  const client = createClient(env.supabaseUrl()!, env.supabaseAnon()!, {
    auth: {
      flowType: "pkce", persistSession: true, autoRefreshToken: false, detectSessionInUrl: false, storageKey: SPEICHER,
      storage: { getItem: (k) => daten.get(k) ?? null, setItem: (k, v) => void daten.set(k, v), removeItem: (k) => void daten.delete(k) },
    },
  });
  return { client, daten };
}

/** Startet „Mit Google anmelden“: Adresse bei Google + Prüfwert, der als Cookie mitgegeben wird. */
export async function googleStart(basisUrl: string, weiter: string): Promise<{ url: string; verifier: string }> {
  nurSupabase();
  const { client, daten } = pkceClient();
  const { data, error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${basisUrl}/auth/callback?weiter=${encodeURIComponent(sichererPfad(weiter))}`, skipBrowserRedirect: true, queryParams: { prompt: "select_account" } },
  });
  const verifier = daten.get(VERIFIER);
  if (error || !data.url || !verifier) throw new Error(error?.message ?? "Google-Anmeldung konnte nicht gestartet werden.");
  return { url: data.url, verifier };
}

/** Rückkehr von Google: Code gegen Sitzung tauschen → { authId, email }. */
export async function googleAbschliessen(code: string, verifier: string): Promise<{ authId: string; email: string } | null> {
  if (authModus() !== "supabase" || !code || !verifier) return null;
  const { client } = pkceClient({ [VERIFIER]: verifier });
  const { data, error } = await client.auth.exchangeCodeForSession(code);
  if (error || !data.user?.email) return null;
  return { authId: data.user.id, email: data.user.email.toLowerCase() };
}

/** Welche Anmeldearten sind aktiv? (Google erst, wenn es in Supabase eingeschaltet ist.) */
let methodenCache: { wert: { google: boolean; passwort: boolean }; bis: number } | null = null;
export async function anmeldeMethoden(): Promise<{ google: boolean; passwort: boolean }> {
  if (authModus() !== "supabase") return { google: false, passwort: false };
  if (methodenCache && methodenCache.bis > Date.now()) return methodenCache.wert;
  let wert = { google: false, passwort: true };
  try {
    const r = await fetch(`${env.supabaseUrl()}/auth/v1/settings`, { headers: { apikey: env.supabaseAnon()! }, cache: "no-store" });
    const d = (await r.json()) as { external?: { google?: boolean; email?: boolean } };
    wert = { google: !!d.external?.google, passwort: d.external?.email !== false };
  } catch {
    /* Standardwerte */
  }
  methodenCache = { wert, bis: Date.now() + 5 * 60_000 };
  return wert;
}
