import { NextResponse } from "next/server";
import { fehler } from "@/lib/llm/route-helfer";
import { nutzerId } from "@/lib/nutzer";
import { PREIS_KEYS, PUNKTE_PAKETE, type PaketKey, type PreisKey } from "@/lib/plaene";
import { effektiverPlan } from "@/lib/campus";
import { punkteAktiv } from "@/lib/punkte";
import { appUrl, checkoutStarten, punkteCheckout } from "@/lib/stripe";
import { store } from "@/lib/db";
import { phase, START_TEXT } from "@/lib/start";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const { preis, zustimmung } = (await req.json().catch(() => ({}))) as { preis?: string; zustimmung?: boolean };
  const paket = !!preis && punkteAktiv() && Object.hasOwn(PUNKTE_PAKETE, preis);
  if (!preis || (!paket && !Object.hasOwn(PREIS_KEYS, preis))) return fehler("Unbekannter Tarif.");
  // Ohne Datenbank gingen bezahlte Abos beim nächsten Neustart verloren.
  if (store().art === "speicher" && (process.env.VERCEL || process.env.STRIPE_SECRET_KEY?.startsWith("sk_live"))) {
    return fehler("Bezahlung ist noch nicht freigeschaltet (Datenbank fehlt).", 503);
  }
  const userId = await nutzerId();
  const konto = await store().konto(userId);
  if (!konto.email) return NextResponse.json({ fehler: "Bitte melde dich an, damit dein Abo an dein Konto gebunden ist.", login: true }, { status: 401 });
  if (paket && (await effektiverPlan(userId)) === "free") return fehler("Punkte gibt es zusätzlich zu Plus, Examen oder Campus.", 402);
  if (phase() === "warteliste") return fehler(`Abos gibt es ab dem ${START_TEXT}.`, 403);
  if (zustimmung !== true) return fehler("Bitte bestätige den Hinweis zum Widerrufsrecht.");
  try {
    if (paket) return NextResponse.json({ url: await punkteCheckout({ userId, paket: preis as PaketKey, basisUrl: appUrl(req), email: konto.email }) });
    return NextResponse.json({ url: await checkoutStarten({ userId, preis: preis as PreisKey, basisUrl: appUrl(req), email: konto.email }) });
  } catch (e) {
    console.error(e);
    return fehler("Bezahlvorgang konnte nicht gestartet werden.", 502);
  }
}
