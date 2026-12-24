import { NextResponse } from "next/server";
import { store } from "@/lib/db";
import { fehler } from "@/lib/llm/route-helfer";
import { NEWSLETTER_TEXT } from "@/lib/newsletter";
import { aktuelleNutzerId } from "@/lib/sitzung";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Nur Konten: Ihre Adresse ist über die Anmeldemail oder Google bestätigt (Double-Opt-in). */
async function angemeldet() {
  const id = await aktuelleNutzerId();
  const email = id ? (await store().konto(id)).email : null;
  return id && email ? { id, email } : null;
}

export async function GET() {
  const k = await angemeldet();
  return NextResponse.json({ aktiv: !!k && (await store().newsletterAktiv(k.id)) });
}

export async function POST(req: Request) {
  const k = await angemeldet();
  if (!k) return fehler("Bitte melde dich an.", 401);
  const { aktiv } = (await req.json().catch(() => ({}))) as { aktiv?: unknown };
  if (typeof aktiv !== "boolean") return fehler("Angabe fehlt.");
  if (aktiv) await store().newsletterAnmelden(k.id, k.email, NEWSLETTER_TEXT);
  else await store().newsletterAbmelden({ userId: k.id });
  return NextResponse.json({ aktiv });
}
