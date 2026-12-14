import { createHash, randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { store } from "./db";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Anonyme Nutzerkennung per httpOnly-Cookie, bis Supabase Auth angebunden ist.
 * Dieselbe ID wird später beim Login dem Konto zugeordnet.
 */
export async function nutzerId(): Promise<string> {
  const c = await cookies();
  let id = c.get("gt_uid")?.value;
  if (!id || !UUID.test(id)) {
    id = randomUUID();
    c.set("gt_uid", id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 365, path: "/" });
  }
  await store().nutzerSichern(id);
  return id;
}

export const hashSchluessel = (k: string) => createHash("sha256").update(k).digest("hex");

/** Neuer API-Schlüssel für das Claude-Plugin; nur der Hash wird gespeichert. */
export async function neuerApiSchluessel(userId: string) {
  const klar = `gt_${randomBytes(24).toString("base64url")}`;
  await store().apiKeySetzen(userId, hashSchluessel(klar));
  return klar;
}

export async function nutzerPerApiSchluessel(header: string | null): Promise<string | null> {
  const k = header?.replace(/^Bearer\s+/i, "").trim();
  if (!k?.startsWith("gt_")) return null;
  return store().nutzerPerApiKey(hashSchluessel(k));
}
