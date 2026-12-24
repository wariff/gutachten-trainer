import { createHash, randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { store } from "./db";

/**
 * Sitzungen: Das Cookie enthält ein Zufallstoken, die Datenbank nur dessen Hash.
 * Ohne Anmeldung gibt es eine anonyme Sitzung; beim Login wird sie einem Konto zugeordnet.
 */
const COOKIE = "gt_sitzung";
const ALT_COOKIE = "gt_uid"; // frühere anonyme Kennung, wird einmalig übernommen
const LAUFZEIT_TAGE = 180;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const hash = (t: string) => createHash("sha256").update(t).digest("hex");
const optionen = () => ({ httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * LAUFZEIT_TAGE, path: "/" });

/** Neue Sitzung für userId anlegen und als Cookie setzen (nur in Route-Handlern/Server-Actions). */
export async function sitzungStarten(userId: string) {
  const c = await cookies();
  const alt = c.get(COOKIE)?.value;
  if (alt) await store().sitzungLoeschen(hash(alt));
  const token = randomBytes(32).toString("base64url");
  await store().nutzerSichern(userId);
  await store().sitzungAnlegen(hash(token), userId, new Date(Date.now() + LAUFZEIT_TAGE * 864e5).toISOString());
  c.set(COOKIE, token, optionen());
  c.delete(ALT_COOKIE);
}

/** Nutzer:in der aktuellen Sitzung, ohne etwas anzulegen (z. B. in Server-Komponenten). */
export async function aktuelleNutzerId(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? store().sitzungNutzer(hash(token)) : null;
}

/** Gehört die aktuelle Sitzung zu einem Konto? Anonyme Sitzungen zählen nicht. */
export async function hatKonto(): Promise<boolean> {
  const id = await aktuelleNutzerId();
  return !!id && !!(await store().konto(id)).email;
}

/** Nutzer:in der aktuellen Sitzung; legt bei Bedarf eine anonyme Sitzung an (nur in Route-Handlern). */
export async function nutzerId(): Promise<string> {
  const vorhanden = await aktuelleNutzerId();
  if (vorhanden) return vorhanden;
  const alt = (await cookies()).get(ALT_COOKIE)?.value;
  const id = alt && UUID.test(alt) ? alt : randomUUID();
  await sitzungStarten(id);
  return id;
}

export async function abmelden() {
  const c = await cookies();
  const t = c.get(COOKIE)?.value;
  if (t) await store().sitzungLoeschen(hash(t));
  c.delete(COOKIE);
  c.delete(ALT_COOKIE);
}
