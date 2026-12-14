import { NextResponse } from "next/server";
import { neuerApiSchluessel, nutzerId } from "@/lib/nutzer";
import { clientIp, pruefeRateLimit } from "@/lib/ratelimit";
import { fehler } from "@/lib/llm/route-helfer";

export const runtime = "nodejs";

/** Erzeugt einen API-Schlüssel für das Claude-Plugin (MCP). Später nur mit aktivem Abo. */
export async function POST(req: Request) {
  const rl = await pruefeRateLimit(`schluessel:${clientIp(req)}`, 5);
  if (!rl.ok) return fehler("Zu viele Anfragen.", 429);
  const schluessel = await neuerApiSchluessel(await nutzerId());
  return NextResponse.json({ schluessel });
}
