import { NextResponse } from "next/server";
import { fehler } from "@/lib/llm/route-helfer";
import { nutzerId } from "@/lib/nutzer";
import { PREIS_KEYS, type PreisKey } from "@/lib/plaene";
import { appUrl, checkoutStarten } from "@/lib/stripe";
import { store } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const { preis } = (await req.json().catch(() => ({}))) as { preis?: string };
  if (!preis || !(preis in PREIS_KEYS)) return fehler("Unbekannter Tarif.");
  // Ohne Datenbank gingen bezahlte Abos beim nächsten Neustart verloren.
  if (store().art === "speicher" && (process.env.VERCEL || process.env.STRIPE_SECRET_KEY?.startsWith("sk_live"))) {
    return fehler("Bezahlung ist noch nicht freigeschaltet (Datenbank fehlt).", 503);
  }
  try {
    return NextResponse.json({ url: await checkoutStarten({ userId: await nutzerId(), preis: preis as PreisKey, basisUrl: appUrl(req) }) });
  } catch (e) {
    console.error(e);
    return fehler("Bezahlvorgang konnte nicht gestartet werden.", 502);
  }
}
