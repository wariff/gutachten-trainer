import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { anmeldungOderWarteliste, googleAbschliessen, PKCE_COOKIE, sichererPfad } from "@/lib/auth";
import { appUrl } from "@/lib/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Rückkehr von Google (über Supabase): Code tauschen, Sitzung starten, weiterleiten. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const basis = appUrl(req);
  const c = await cookies();
  const verifier = c.get(PKCE_COOKIE)?.value ?? "";
  c.delete({ name: PKCE_COOKIE, path: "/auth/callback" });
  const nutzer = await googleAbschliessen(url.searchParams.get("code") ?? "", verifier);
  if (!nutzer) return NextResponse.redirect(`${basis}/anmelden?fehler=google`);
  if (!(await anmeldungOderWarteliste(nutzer.authId, nutzer.email))) return NextResponse.redirect(`${basis}/registrieren?fehler=warteliste`);
  const ziel = sichererPfad(url.searchParams.get("weiter"));
  return NextResponse.redirect(`${basis}${ziel}${ziel.includes("?") ? "&" : "?"}login=ok`);
}
