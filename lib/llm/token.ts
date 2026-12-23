import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

/**
 * Verschlüsselt serverinterne Daten (z. B. Analyse mit erwarteten Merkmalen),
 * damit der Browser sie zurückreichen kann, ohne sie lesen zu können.
 */
const schluessel = () =>
  createHash("sha256").update(process.env.ANALYSE_SECRET || process.env.ANTHROPIC_API_KEY || "nur-lokal").digest();

const GUELTIG_MS = 24 * 60 * 60 * 1000;

export function versiegle(daten: unknown): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", schluessel(), iv);
  const inhalt = Buffer.concat([c.update(JSON.stringify({ d: daten, t: Date.now() }), "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), inhalt]).toString("base64url");
}

export function oeffne<T>(token: string): T | null {
  try {
    const roh = Buffer.from(token, "base64url");
    const d = createDecipheriv("aes-256-gcm", schluessel(), roh.subarray(0, 12));
    d.setAuthTag(roh.subarray(12, 28));
    const json = JSON.parse(Buffer.concat([d.update(roh.subarray(28)), d.final()]).toString("utf8"));
    if (Date.now() - json.t > GUELTIG_MS) return null;
    return json.d as T;
  } catch {
    return null;
  }
}

export const hash = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 32);
