import { createHmac } from "node:crypto";
import { store } from "./db";
import { env } from "./env";

/**
 * Einfaches Rate-Limiting pro IP (Fixed Window).
 * - Mit UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN: global über alle Instanzen (Upstash REST, keine Extra-Dependency).
 * - Mit Datenbank (Supabase): global über die Zählertabelle. Serverless-Instanzen teilen keinen Arbeitsspeicher,
 *   ein reines In-Memory-Limit greift dort praktisch nicht.
 * - Sonst: In-Memory pro Server-Instanz (lokal, Tests).
 */

const LIMIT = Number(process.env.RATE_LIMIT_PRO_STUNDE || 10);
const FENSTER_SEK = 60 * 60;

const speicher = new Map<string, { anzahl: number; reset: number }>();

export type RateLimitErgebnis = { ok: boolean; verbleibend: number; resetSek: number };

export async function pruefeRateLimit(schluessel: string, limit = LIMIT): Promise<RateLimitErgebnis> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    try {
      return await upstash(url, token, schluessel, limit);
    } catch (e) {
      console.error("Rate-Limit (Upstash) fehlgeschlagen, nutze In-Memory:", e);
    }
  }
  if (store().art === "supabase") {
    try {
      return await datenbank(schluessel, limit);
    } catch (e) {
      console.error("Rate-Limit (Datenbank) fehlgeschlagen, nutze In-Memory:", (e as Error).message);
    }
  }
  return inMemory(schluessel, limit);
}

/** Stundenfenster in der Zählertabelle. Gespeichert wird nur ein HMAC, keine IP- oder E-Mail-Adresse. */
async function datenbank(schluessel: string, limit: number): Promise<RateLimitErgebnis> {
  const jetzt = new Date();
  const geheim = process.env.ANALYSE_SECRET || env.supabaseService() || "gt-lokal";
  const kennung = createHmac("sha256", geheim).update(schluessel).digest("hex").slice(0, 32);
  const anzahl = await store().zaehlerErhoehen(`rl:${kennung}:${jetzt.getUTCHours()}`, jetzt.toISOString().slice(0, 10), 1);
  return { ok: anzahl <= limit, verbleibend: Math.max(0, limit - anzahl), resetSek: 3600 - (jetzt.getUTCMinutes() * 60 + jetzt.getUTCSeconds()) };
}

function inMemory(schluessel: string, limit: number): RateLimitErgebnis {
  const jetzt = Date.now();
  let e = speicher.get(schluessel);
  if (!e || e.reset <= jetzt) {
    e = { anzahl: 0, reset: jetzt + FENSTER_SEK * 1000 };
    speicher.set(schluessel, e);
  }
  e.anzahl++;
  if (speicher.size > 10000) {
    for (const [k, v] of speicher) if (v.reset <= jetzt) speicher.delete(k);
  }
  return {
    ok: e.anzahl <= limit,
    verbleibend: Math.max(0, limit - e.anzahl),
    resetSek: Math.ceil((e.reset - jetzt) / 1000),
  };
}

async function upstash(url: string, token: string, schluessel: string, limit: number): Promise<RateLimitErgebnis> {
  const key = `gt:rl:${schluessel}`;
  const res = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify([
      ["INCR", key],
      ["EXPIRE", key, String(FENSTER_SEK), "NX"],
      ["TTL", key],
    ]),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Upstash ${res.status}`);
  const [anzahl, , ttl] = ((await res.json()) as { result: number }[]).map((r) => Number(r.result));
  return {
    ok: anzahl <= limit,
    verbleibend: Math.max(0, limit - anzahl),
    resetSek: ttl > 0 ? ttl : FENSTER_SEK,
  };
}

export const ipAus = (h: { get(name: string): string | null }) => (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "unbekannt").trim();
export const clientIp = (req: Request) => ipAus(req.headers);
