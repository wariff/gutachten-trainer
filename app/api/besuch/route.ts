import { bereich, istBot, zaehlen } from "@/lib/besucher";
import { clientIp, pruefeRateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Zählt einen Seitenaufruf. Antwortet immer 204, damit die Seite nie darauf wartet oder scheitert. */
export async function POST(req: Request) {
  try {
    const ua = req.headers.get("user-agent") ?? "";
    const pfad = bereich(((await req.json()) as { pfad?: unknown } | null)?.pfad);
    const ip = clientIp(req);
    if (pfad && !istBot(ua) && (await pruefeRateLimit(`besuch:${ip}`, 300)).ok) await zaehlen(pfad, ip, ua);
  } catch (e) {
    console.error("Besucherzähler:", (e as Error).message);
  }
  return new Response(null, { status: 204 });
}
