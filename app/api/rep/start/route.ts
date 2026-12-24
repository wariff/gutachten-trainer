import { NextResponse } from "next/server";
import { repStarten } from "@/lib/agenten/repetitor";
import { erstatte, mitDeckel, verbrauche } from "@/lib/kontingent";
import { fehler, fehlerAntwort, vorbereiten } from "@/lib/llm/route-helfer";
import { nutzerId } from "@/lib/nutzer";

export const runtime = "nodejs";
export const maxDuration = 300; // beim ersten Mal pro Fall entsteht die Musterlösung

type Body = { fallId?: string; niveau?: string };

export async function POST(req: Request) {
  const v = await vorbereiten<Body>(req, "analyse");
  if (!v.ok) return v.antwort;
  const niveau = ["grundlagen", "fortgeschritten", "examen"].includes(String(v.body.niveau)) ? (v.body.niveau as "examen") : null;
  if (!v.body.fallId || !niveau) return fehler("Fall und Niveau fehlen.");
  const userId = await nutzerId();
  let buchung;
  try {
    buchung = await verbrauche(userId, "rep");
  } catch (e) {
    return fehlerAntwort(e);
  }
  try {
    return NextResponse.json(await mitDeckel(userId, () => repStarten({ userId, caseId: v.body.fallId!, niveau, schluessel: v.schluessel })));
  } catch (e) {
    await erstatte(userId, buchung);
    return fehlerAntwort(e);
  }
}
