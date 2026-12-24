import { NextResponse } from "next/server";
import { nutzerId } from "@/lib/nutzer";
import { oeffneAnalyse } from "@/lib/llm/analyse-token";
import { schrittFeedback } from "@/lib/llm/dienste";
import { mitDeckel } from "@/lib/kontingent";
import { fallKontextAsync } from "@/lib/llm/fall-kontext";
import { fehlerAntwort, fehler, MAX, vorbereiten } from "@/lib/llm/route-helfer";

export const runtime = "nodejs";
export const maxDuration = 60;

type Body = { fallId?: string; sachverhalt?: string; fallfrage?: string; analyseToken?: string; idx?: number; text?: string };

export async function POST(req: Request) {
  const v = await vorbereiten<Body>(req, "schritt");
  if (!v.ok) return v.antwort;
  const ctx = await fallKontextAsync(v.body, await nutzerId());
  if (typeof ctx === "string") return fehler(ctx);
  const analyse = oeffneAnalyse(v.body.analyseToken, ctx);
  if (!analyse) return fehler("Das Training ist abgelaufen. Bitte starte es neu.", 410);
  const idx = Number(v.body.idx);
  const text = (v.body.text ?? "").trim();
  if (!Number.isInteger(idx) || !analyse.schritte[idx]) return fehler("Unbekannter Schritt.");
  if (text.length < 20) return fehler("Bitte schreib zuerst einen Versuch (mind. 20 Zeichen).");
  if (text.length > MAX.schritt) return fehler("Der Schritt ist zu lang.");
  try {
    return NextResponse.json(await mitDeckel(await nutzerId(), () => schrittFeedback(ctx, analyse, idx, text, { schluessel: v.schluessel })));
  } catch (e) {
    return fehlerAntwort(e);
  }
}
