import { createClient } from "@supabase/supabase-js";
import { store } from "./db";
import { domainBeitritt } from "./campus";
import { oeffne, versiegle } from "./llm/token";
import { aktuelleNutzerId, sitzungStarten } from "./sitzung";

/**
 * Login per E-Mail-Link.
 * - "supabase": Supabase Auth verschickt den Link (E-Mail-Vorlage nutzt token_hash, siehe docs/login.md).
 * - "dev": ohne Supabase und nicht in Produktion – der Link wird direkt zurückgegeben (nur Entwicklung/Tests).
 */
export function authModus(): "supabase" | "dev" | "aus" {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY) return "supabase";
  if (process.env.NODE_ENV !== "production" || process.env.AUTH_DEV_LINKS === "1") return "dev";
  return "aus";
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const istEmail = (e: string) => EMAIL.test(e) && e.length <= 254;

/** Nur relative Pfade als Rücksprungziel (keine offenen Weiterleitungen). */
export const sichererPfad = (p: string | null | undefined) => (p && /^\/(?!\/)[\w\-/?=&%.]*$/.test(p) ? p : "/einstellungen");

const anon = () => createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });

export async function linkSenden(email: string, basisUrl: string, weiter: string): Promise<{ devLink?: string }> {
  const m = authModus();
  const ziel = `${basisUrl}/auth/bestaetigen?weiter=${encodeURIComponent(sichererPfad(weiter))}`;
  if (m === "supabase") {
    const { error } = await anon().auth.signInWithOtp({ email, options: { emailRedirectTo: ziel, shouldCreateUser: true } });
    if (error) throw new Error(error.message);
    return {};
  }
  if (m === "dev") {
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
    userId = (await aktuelleNutzerId()) ?? crypto.randomUUID();
    await s.nutzerSichern(userId);
    await s.kontoVerknuepfen(userId, authId, email);
  }
  await sitzungStarten(userId); // neues Token nach Login (Session-Fixation vermeiden)
  await domainBeitritt(userId, email);
  return userId;
}
