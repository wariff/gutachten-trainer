import { NextResponse } from "next/server";
import { neuerApiSchluessel, nutzerId } from "@/lib/nutzer";
import { clientIp, pruefeRateLimit } from "@/lib/ratelimit";
import { fehler } from "@/lib/llm/route-helfer";
import { planVon } from "@/lib/kontingent";
import { PLAENE } from "@/lib/plaene";

export const runtime = "nodejs";

/** Erzeugt einen API-Schlüssel für das Claude-Plugin (MCP). Später nur mit aktivem Abo. */
export async function POST(req: Request) {
  const rl = await pruefeRateLimit(`schluessel:${clientIp(req)}`, 5);
  if (!rl.ok) return fehler("Zu viele Anfragen.", 429);
  const userId = await nutzerId();
  if (!PLAENE[await planVon(userId)].plugin) return NextResponse.json({ fehler: "Zugangsschlüssel und Claude-Plugin gibt es ab dem Plan Plus.", upgrade: true }, { status: 402 });
  const schluessel = await neuerApiSchluessel(userId);
  return NextResponse.json({ schluessel });
}
