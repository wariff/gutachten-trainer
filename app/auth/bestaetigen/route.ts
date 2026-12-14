import { NextResponse } from "next/server";
import { anmeldungAbschliessen, linkPruefen, sichererPfad } from "@/lib/auth";
import { appUrl } from "@/lib/stripe";

export const runtime = "nodejs";

/** Ziel des Login-Links: prüfen, Sitzung starten, zurückleiten. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const basis = appUrl(req);
  const ziel = sichererPfad(url.searchParams.get("weiter"));
  const nutzer = await linkPruefen(url.searchParams);
  if (!nutzer) return NextResponse.redirect(`${basis}/anmelden?fehler=link`);
  await anmeldungAbschliessen(nutzer.authId, nutzer.email);
  return NextResponse.redirect(`${basis}${ziel}${ziel.includes("?") ? "&" : "?"}login=ok`);
}
