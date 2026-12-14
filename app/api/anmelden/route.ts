import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { fehler } from "@/lib/llm/route-helfer";
import { nutzerPerApiSchluessel } from "@/lib/nutzer";
import { clientIp, pruefeRateLimit } from "@/lib/ratelimit";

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
  (await cookies()).set("gt_uid", userId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 365, path: "/" });
  return NextResponse.json({ ok: true });
}
