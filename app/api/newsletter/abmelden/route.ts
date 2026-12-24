import { NextResponse } from "next/server";
import { store } from "@/lib/db";
import { fehler } from "@/lib/llm/route-helfer";

export const runtime = "nodejs";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Abmelden ohne Anmeldung, auch per Ein-Klick-Abmeldung des Mailprogramms (List-Unsubscribe-Post). */
export async function POST(req: Request) {
  const token = new URL(req.url).searchParams.get("t") ?? "";
  if (!UUID.test(token)) return fehler("Der Abmeldelink ist unvollständig.");
  await store().newsletterAbmelden({ token });
  return NextResponse.json({ aktiv: false });
}
