import { NextResponse } from "next/server";
import { fehler } from "@/lib/llm/route-helfer";
import { nutzerPerApiSchluessel } from "@/lib/nutzer";
import { clientIp, pruefeRateLimit } from "@/lib/ratelimit";
import { sitzungStarten } from "@/lib/sitzung";

export const runtime = "nodejs";

/**
 * Konto auf ein anderes Gerät übertragen: Zugangsschlüssel (gt_…) eingeben → dieses Gerät gehört zum Konto.
 * Übergangslösung bis zum Login mit Supabase Auth.
 */
export async function POST(req: Request) {
  const rl = await pruefeRateLimit(`anmelden:${clientIp(req)}`, 10);
  if (!rl.ok) return fehler("Zu viele Versuche. Bitte später erneut.", 429);
  const { schluessel } = (await req.json().catch(() => ({}))) as { schluessel?: string };
  const userId = await nutzerPerApiSchluessel(schluessel ? `Bearer ${schluessel}` : null);
  if (!userId) return fehler("Schlüssel ungültig.", 401);
  await sitzungStarten(userId);
  return NextResponse.json({ ok: true });
}
