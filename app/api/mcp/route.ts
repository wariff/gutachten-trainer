import { NextResponse } from "next/server";
import { verarbeite } from "@/lib/mcp/server";
import { nutzerPerApiSchluessel } from "@/lib/nutzer";
import { clientIp, pruefeRateLimit } from "@/lib/ratelimit";
import { planVon } from "@/lib/kontingent";
import { PLAENE } from "@/lib/plaene";

export const runtime = "nodejs";
export const maxDuration = 300;

/** MCP-Endpunkt für das Claude-Plugin. Auth: Authorization: Bearer gt_… (Schlüssel unter /einstellungen). */
export async function POST(req: Request) {
  const userId = await nutzerPerApiSchluessel(req.headers.get("authorization"));
  if (!userId) {
    return NextResponse.json({ jsonrpc: "2.0", id: null, error: { code: -32001, message: "Ungültiger oder fehlender API-Schlüssel." } }, { status: 401, headers: { "WWW-Authenticate": "Bearer" } });
  }
  if (!PLAENE[await planVon(userId)].plugin) {
    return NextResponse.json({ jsonrpc: "2.0", id: null, error: { code: -32003, message: "Das Claude-Plugin ist ab dem Plan Plus enthalten." } }, { status: 402 });
  }
  const rl = await pruefeRateLimit(`mcp:${userId}`, Number(process.env.RATE_LIMIT_MCP || 120));
  if (!rl.ok) return NextResponse.json({ jsonrpc: "2.0", id: null, error: { code: -32002, message: "Limit erreicht." } }, { status: 429 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400 });
  }
  const k = { userId, schluessel: clientIp(req) };
  if (Array.isArray(body)) {
    if (body.length > 10) return NextResponse.json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Zu viele Anfragen in einem Stapel (max. 10)." } }, { status: 400 });
    const antworten = (await Promise.all(body.map((n) => verarbeite(n, k)))).filter(Boolean);
    return antworten.length ? NextResponse.json(antworten) : new NextResponse(null, { status: 202 });
  }
  const a = await verarbeite(body as Parameters<typeof verarbeite>[0], k);
  return a ? NextResponse.json(a) : new NextResponse(null, { status: 202 });
}

export async function GET() {
  // Kein serverseitiger Event-Stream: Antworten kommen direkt als JSON.
  return new NextResponse(null, { status: 405, headers: { Allow: "POST" } });
}
