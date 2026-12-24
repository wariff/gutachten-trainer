import { NextResponse } from "next/server";
import { abgabeVerarbeiten, eigenenFallAnlegen } from "@/lib/agenten/orchestrator";
import { store } from "@/lib/db";
import { fehler, fehlerAntwort, MAX, vorbereiten } from "@/lib/llm/route-helfer";
import { erstatte, mitDeckel, verbrauche, type Buchung } from "@/lib/kontingent";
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

  // Eigene Sachverhalte brauchen jedes Mal eine neue Musterlösung und haben deshalb ein eigenes Kontingent.
  const eigen = !b.caseId || b.caseId === "eigen";
  const sv = (b.sachverhalt ?? "").trim();
  if (eigen && (sv.length < 50 || sv.length > MAX.sachverhalt)) return fehler("Sachverhalt fehlt oder ist zu lang.");
  if (!eigen && !(await store().fall(b.caseId!))) return fehler("Unbekannter Fall.", 404);

  const userId = await nutzerId();
  const buchungen: Buchung[] = [];
  try {
    buchungen.push(await verbrauche(userId, "auswertung"));
    if (eigen) buchungen.push(await verbrauche(userId, "eigen"));
  } catch (e) {
    for (const b of buchungen) await erstatte(userId, b);
    return fehlerAntwort(e);
  }
  try {
    const { caseId, r } = await mitDeckel(userId, async () => {
      const caseId = eigen ? (await eigenenFallAnlegen(userId, sv, (b.fallfrage ?? "").trim().slice(0, MAX.fallfrage))).id : b.caseId!;
      return { caseId, r: await abgabeVerarbeiten({ userId, schluessel: v.schluessel, caseId, gliederung, text, ocrQuelle: b.ocrQuelle ?? null }) };
    });
    // Free: Kurzkorrektur (schwerste Anmerkungen); der Rest bleibt auf dem Server.
    return NextResponse.json(buchungen.every((x) => istFree(x.plan)) ? { ...kurzErgebnis(r), caseId } : { ...r, caseId, vollversion: true });
  } catch (e) {
    for (const b of buchungen) await erstatte(userId, b);
    return fehlerAntwort(e);
  }
}
