import { NextResponse } from "next/server";
import { fehler } from "@/lib/llm/route-helfer";
import { nutzerId } from "@/lib/nutzer";
import { appUrl, portalStarten } from "@/lib/stripe";

export const runtime = "nodejs";

/** Stripe-Kundenportal: Tarif wechseln, kündigen, Rechnungen, Zahlungsmethode. */
export async function POST(req: Request) {
  try {
    return NextResponse.json({ url: await portalStarten(await nutzerId(), appUrl(req)) });
  } catch (e) {
    return fehler(e instanceof Error ? e.message : "Portal nicht verfügbar.", 400);
  }
}
