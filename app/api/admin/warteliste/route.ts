import { NextResponse } from "next/server";
import { istAdmin } from "@/lib/admin";
import { csvAntwort } from "@/lib/csv";
import { store } from "@/lib/db";
import { fehler } from "@/lib/llm/route-helfer";
import { mailBereit } from "@/lib/mail";
import { SEITE_URL } from "@/lib/seite";
import { wartelisteMail } from "@/lib/warteliste";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Bestätigte Adressen als CSV, mit persönlichem Abmeldelink für jede Mail. */
export async function GET() {
  if (!(await istAdmin())) return fehler("Kein Zugriff.", 403);
  return csvAntwort("warteliste.csv", ["email", "bestaetigt_am", "abmeldelink"], (await store().wartelisteListe()).map((e) => [e.email, e.seit, `${SEITE_URL}/warteliste/abmelden?t=${e.token}`]));
}

export const maxDuration = 60;
const JE_AUFRUF = 40;

/** Ausstehende Bestätigungsmails nachsenden, nacheinander (Resend erlaubt nur wenige Anfragen je Sekunde). */
export async function POST() {
  if (!(await istAdmin())) return fehler("Kein Zugriff.", 403);
  if (!mailBereit()) return fehler("Der Mailversand ist noch nicht eingerichtet (RESEND_API_KEY fehlt in Vercel).", 503);
  const offen = await store().wartelisteAusstehend();
  let gesendet = 0;
  for (const e of offen.slice(0, JE_AUFRUF)) {
    if (!(await wartelisteMail(e.email, e.token, false))) break;
    await store().wartelisteMailGesendet(e.token);
    gesendet++;
    if (gesendet < Math.min(offen.length, JE_AUFRUF)) await new Promise((r) => setTimeout(r, 550));
  }
  return NextResponse.json({ gesendet, offen: offen.length - gesendet });
}
