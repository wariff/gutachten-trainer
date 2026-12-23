import { NextResponse } from "next/server";
import { musterloesungFuerNutzer } from "@/lib/agenten/orchestrator";
import { fehler, fehlerAntwort } from "@/lib/llm/route-helfer";
import { aboSicherstellen } from "@/lib/kontingent";
import { nutzerId } from "@/lib/nutzer";

export const runtime = "nodejs";

/** Musterlösung nur nach eigener Abgabe zu genau diesem Fall. */
export async function GET(req: Request) {
  const caseId = new URL(req.url).searchParams.get("caseId");
  if (!caseId) return fehler("caseId fehlt.");
  try {
    const userId = await nutzerId();
    await aboSicherstellen(userId, "Die Musterlösung");
    return NextResponse.json(await musterloesungFuerNutzer(userId, caseId));
  } catch (e) {
    return fehlerAntwort(e);
  }
}
