import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * Betreiber-Zugang: Wer das ADMIN_SECRET kennt, bekommt ein kurzlebiges, signiertes Cookie.
 * Das Secret selbst steht nie im Cookie; mit einem neuen ADMIN_SECRET werden alle Admin-Sitzungen ungültig.
 */
export const ADMIN_COOKIE = "gt_admin";
const STUNDEN = 12;

const secret = () => {
  const s = process.env.ADMIN_SECRET;
  return s && s.length >= 24 ? s : null;
};
const gleich = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const signatur = (ablauf: string, s: string) => createHmac("sha256", s).update(`admin|${ablauf}`).digest("base64url");

export const adminSecretStimmt = (eingabe: string) => {
  const s = secret();
  return !!s && gleich(eingabe, s);
};

export function adminToken(jetzt = Date.now()): string | null {
  const s = secret();
  if (!s) return null;
  const ablauf = String(jetzt + STUNDEN * 3600_000);
  return `${ablauf}.${signatur(ablauf, s)}`;
}

export function adminTokenGueltig(token: string | undefined, jetzt = Date.now()): boolean {
  const s = secret();
  if (!s || !token) return false;
  const [ablauf, sig] = token.split(".");
  return !!ablauf && !!sig && Number(ablauf) > jetzt && gleich(sig, signatur(ablauf, s));
}

export const adminCookieOptionen = () => ({ httpOnly: true, sameSite: "strict" as const, secure: process.env.NODE_ENV === "production", maxAge: STUNDEN * 3600, path: "/" });

export async function istAdmin(): Promise<boolean> {
  return adminTokenGueltig((await cookies()).get(ADMIN_COOKIE)?.value);
}
