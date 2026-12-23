import { createHash, randomBytes } from "node:crypto";
import { store } from "./db";

export { nutzerId } from "./sitzung";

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
