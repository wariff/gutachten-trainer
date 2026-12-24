import { NextResponse } from "next/server";
import { nutzerId } from "@/lib/nutzer";
import { oeffneAnalyse } from "@/lib/llm/analyse-token";
import { hinweis } from "@/lib/llm/dienste";
import { mitDeckel } from "@/lib/kontingent";
import { fallKontextAsync } from "@/lib/llm/fall-kontext";
import { fehlerAntwort, fehler, MAX, vorbereiten } from "@/lib/llm/route-helfer";

export const runtime = "nodejs";
export const maxDuration = 60;

type Body = { fallId?: string; sachverhalt?: string; fallfrage?: string; analyseToken?: string; idx?: number; stufe?: number; text?: string };

/** Hint-Stufen 2–4 (Stufe 1 = Eselsbrücke, läuft ohne LLM im Browser). */
export async function POST(req: Request) {
  const v = await vorbereiten<Body>(req, "hinweis");
  if (!v.ok) return v.antwort;
  const ctx = await fallKontextAsync(v.body, await nutzerId());
  if (typeof ctx === "string") return fehler(ctx);
  const analyse = oeffneAnalyse(v.body.analyseToken, ctx);
  if (!analyse) return fehler("Das Training ist abgelaufen. Bitte starte es neu.", 410);
  const idx = Number(v.body.idx);
  const stufe = Number(v.body.stufe);
  if (!Number.isInteger(idx) || !analyse.schritte[idx]) return fehler("Unbekannter Schritt.");
  if (stufe !== 2 && stufe !== 3 && stufe !== 4) return fehler("Ungültige Hinweis-Stufe.");
  try {
    const h = await mitDeckel(await nutzerId(), () => hinweis(ctx, analyse, idx, stufe, (v.body.text ?? "").slice(0, MAX.schritt), { schluessel: v.schluessel }));
    return NextResponse.json({ stufe, ...h });
  } catch (e) {
    return fehlerAntwort(e);
  }
}
