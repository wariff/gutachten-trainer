import { NextResponse } from "next/server";
import { oeffentlich, repSitzungLesen } from "@/lib/agenten/repetitor";
import { fehler, fehlerAntwort } from "@/lib/llm/route-helfer";
import { nutzerId } from "@/lib/nutzer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Laufende Besprechung wieder laden (z. B. nach Neuladen der Seite). */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return fehler("id fehlt.");
  try {
    return NextResponse.json(oeffentlich(await repSitzungLesen(await nutzerId(), id)));
  } catch (e) {
    return fehlerAntwort(e);
  }
}
