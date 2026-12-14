import { NextResponse } from "next/server";
import { ereignisVerarbeiten, stripe } from "@/lib/stripe";

export const runtime = "nodejs";

/** Stripe-Webhook. Signatur wird mit STRIPE_WEBHOOK_SECRET geprüft. */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const sig = req.headers.get("stripe-signature");
  if (!secret || !sig) return NextResponse.json({ fehler: "Webhook nicht konfiguriert." }, { status: 400 });
  const roh = await req.text();
  let ereignis;
  try {
    ereignis = await stripe().webhooks.constructEventAsync(roh, sig, secret);
  } catch {
    return NextResponse.json({ fehler: "Ungültige Signatur." }, { status: 400 });
  }
  try {
    const ergebnis = await ereignisVerarbeiten(ereignis);
    return NextResponse.json({ ok: true, ergebnis });
  } catch (e) {
    console.error("Webhook fehlgeschlagen:", e);
    return NextResponse.json({ fehler: "Verarbeitung fehlgeschlagen." }, { status: 500 }); // Stripe wiederholt
  }
}
