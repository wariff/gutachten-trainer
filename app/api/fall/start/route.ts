import { after, NextResponse } from "next/server";
import { musterloesungSichern } from "@/lib/agenten/orchestrator";
import { store } from "@/lib/db";
import { fehler } from "@/lib/llm/route-helfer";
import { clientIp } from "@/lib/ratelimit";
import { fallZugriff } from "@/lib/campus";
import { nutzerId } from "@/lib/nutzer";

export const runtime = "nodejs";
export const maxDuration = 300;

/** Fall starten: Musterlösung (Löser ↔ Kritiker) wird im Hintergrund einmal pro Fall erzeugt und gecacht. */
export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return fehler("ANTHROPIC_API_KEY ist nicht gesetzt.", 500);
  const { caseId } = (await req.json().catch(() => ({}))) as { caseId?: string };
  const fall = caseId ? await store().fall(caseId) : null;
  if (!fall || fall.ownerId) return fehler("Unbekannter Bibliotheksfall.", 404);
  if (fall.orgId && !(await fallZugriff(await nutzerId(), fall))) return fehler("Kein Zugriff.", 403);
  if (await store().musterloesung(fall.id)) return NextResponse.json({ status: "bereit" });
  after(() => musterloesungSichern(fall.id, clientIp(req)).catch((e) => console.error("Musterlösung fehlgeschlagen:", e)));
  return NextResponse.json({ status: "wird_erstellt" });
}
