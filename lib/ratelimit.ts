/**
 * Einfaches Rate-Limiting pro IP (Fixed Window).
 * - Mit UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN: global über alle Instanzen (Upstash REST, keine Extra-Dependency).
 * - Ohne: In-Memory pro Server-Instanz (für lokal/kleine Deployments).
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
  return inMemory(schluessel, limit);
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

export function clientIp(req: Request) {
  const xff = req.headers.get("x-forwarded-for");
  return (xff?.split(",")[0] || req.headers.get("x-real-ip") || "unbekannt").trim();
}
