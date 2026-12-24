import { NextResponse } from "next/server";
import { store } from "@/lib/db";
import { deckelProzent, KI_KOSTEN } from "@/lib/kontingent";
import { aktuelleNutzerId } from "@/lib/sitzung";
import { PLAENE } from "@/lib/plaene";
import { wirksamerPlan } from "@/lib/campus";
import { punkteAktiv, punkteStand } from "@/lib/punkte";
import { zeitraum } from "@/lib/zeitraum";
import { ereignisVerarbeiten, stripe } from "@/lib/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Abo-Status und Monatsnutzung. Mit ?session_id=… wird ein gerade abgeschlossener Checkout sofort übernommen. */
export async function GET(req: Request) {
  // Nur lesen, keine anonyme Sitzung anlegen: Eine Abfrage, die beim Login noch läuft, würde sonst das neue Login-Cookie überschreiben.
  const userId = await aktuelleNutzerId();
  if (!userId) {
    const { name, limits } = PLAENE.free;
    return NextResponse.json({ plan: "free", eigenerPlan: "free", angemeldet: false, planName: name, limits, nutzung: {}, periodeEnde: null, kunde: false });
  }
  const sessionId = new URL(req.url).searchParams.get("session_id");
  if (sessionId && process.env.STRIPE_SECRET_KEY) {
    try {
      const cs = await stripe().checkout.sessions.retrieve(sessionId);
      if (cs.client_reference_id === userId && cs.status === "complete") {
        await ereignisVerarbeiten({ id: `sync_${cs.id}`, type: "checkout.session.completed", data: { object: cs } } as never);
      }
    } catch (e) {
      console.error("Checkout-Abgleich fehlgeschlagen:", e);
    }
  }
  const s = store();
  const [{ plan, abo }, konto, punkte] = await Promise.all([wirksamerPlan(userId), s.konto(userId), punkteStand(userId)]);
  const { start, ende } = zeitraum(abo);
  const nutzung = await s.nutzung(userId, start);
  const deckel = deckelProzent(nutzung, plan);
  delete nutzung[KI_KOSTEN]; // Beträge bleiben intern, sichtbar ist nur der Anteil
  return NextResponse.json({ neustart: ende, punkte, punkteKauf: punkteAktiv() && plan !== "free", deckel, plan, eigenerPlan: abo.plan, angemeldet: !!konto.email, planName: PLAENE[plan].name, limits: PLAENE[plan].limits, nutzung, periodeEnde: abo.periodeEnde, kunde: !!abo.stripeCustomerId });
}
