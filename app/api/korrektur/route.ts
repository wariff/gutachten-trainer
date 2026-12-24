import { NextResponse } from "next/server";
import { oeffneAnalyse } from "@/lib/llm/analyse-token";
import { werteAus } from "@/lib/llm/dienste";
import { fallKontextAsync } from "@/lib/llm/fall-kontext";
import { fehler, fehlerAntwort, MAX, vorbereiten } from "@/lib/llm/route-helfer";
import { erstatte, mitDeckel, verbrauche } from "@/lib/kontingent";
import { nutzerId } from "@/lib/nutzer";
import { istFree, kurzKorrektur } from "@/lib/vorschau";

export const runtime = "nodejs";
export const maxDuration = 120;

type Body = {
  fallId?: string;
  eigenerSachverhalt?: string;
  eigeneFallfrage?: string;
  loesung?: string;
  analyseToken?: string;
  hausarbeit?: boolean;
};

export async function POST(req: Request) {
  const v = await vorbereiten<Body>(req, "auswertung");
  if (!v.ok) return v.antwort;
  const { body } = v;

  const loesung = (body.loesung ?? "").trim();
  if (loesung.length < 100) return fehler("Die Lösung ist zu kurz (mind. 100 Zeichen).");
  if (loesung.length > MAX.loesung) return fehler(`Die Lösung ist zu lang (max. ${MAX.loesung} Zeichen).`);

  const ctx = await fallKontextAsync(body, await nutzerId());
  if (typeof ctx === "string") return fehler(ctx);

  const userId = await nutzerId();
  let buchung;
  try {
    buchung = await verbrauche(userId, "auswertung");
  } catch (e) {
    return fehlerAntwort(e); // nichts verbraucht → nichts erstatten
  }
  try {
    const k = await mitDeckel(userId, () => werteAus(ctx, loesung, {
      schluessel: v.schluessel,
      modell: v.modellDeep,
      analyse: oeffneAnalyse(body.analyseToken, ctx),
      hausarbeit: !!body.hausarbeit,
    }));
    return NextResponse.json(istFree(buchung.plan) ? kurzKorrektur(k) : k);
  } catch (e) {
    await erstatte(userId, buchung);
    return fehlerAntwort(e);
  }
}
