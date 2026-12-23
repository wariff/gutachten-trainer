import { NextResponse } from "next/server";
import { abgabeVerarbeiten, eigenenFallAnlegen } from "@/lib/agenten/orchestrator";
import { store } from "@/lib/db";
import { fehler, fehlerAntwort, MAX, vorbereiten } from "@/lib/llm/route-helfer";
import { erstatte, verbrauche } from "@/lib/kontingent";
import { nutzerId } from "@/lib/nutzer";
import { istFree, kurzErgebnis } from "@/lib/vorschau";

export const runtime = "nodejs";
export const maxDuration = 300;

type Body = { caseId?: string; sachverhalt?: string; fallfrage?: string; gliederung?: string; text?: string; ocrQuelle?: string };

/** Abgabe: Gliederung + Text → Diagnose → Tutor → Lernermodell. */
export async function POST(req: Request) {
  const v = await vorbereiten<Body>(req, "auswertung");
  if (!v.ok) return v.antwort;
  const b = v.body;
  const gliederung = (b.gliederung ?? "").trim();
  const text = (b.text ?? "").trim();
  if (gliederung.length < 20) return fehler("Bitte zuerst eine Gliederung schreiben (mind. 20 Zeichen).");
  if (text.length < 100) return fehler("Die Lösung ist zu kurz (mind. 100 Zeichen).");
  if (text.length > MAX.loesung || gliederung.length > 4000) return fehler("Text oder Gliederung zu lang.");

  const userId = await nutzerId();
  let plan;
  try {
    plan = (await verbrauche(userId, "auswertung")).plan;
  } catch (e) {
    return fehlerAntwort(e);
  }
  try {
    let caseId = b.caseId;
    if (!caseId || caseId === "eigen") {
      const sv = (b.sachverhalt ?? "").trim();
      if (sv.length < 50 || sv.length > MAX.sachverhalt) return fehler("Sachverhalt fehlt oder ist zu lang.");
      caseId = (await eigenenFallAnlegen(userId, sv, (b.fallfrage ?? "").trim().slice(0, MAX.fallfrage))).id;
    } else if (!(await store().fall(caseId))) {
      return fehler("Unbekannter Fall.", 404);
    }
    const r = await abgabeVerarbeiten({ userId, schluessel: v.schluessel, caseId, gliederung, text, ocrQuelle: b.ocrQuelle ?? null });
    // Free: Kurzkorrektur (schwerste Anmerkungen); der Rest bleibt auf dem Server.
    return NextResponse.json(istFree(plan) ? { ...kurzErgebnis(r), caseId } : { ...r, caseId, vollversion: true });
  } catch (e) {
    await erstatte(userId, "auswertung");
    return fehlerAntwort(e);
  }
}
