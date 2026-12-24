import { NextResponse } from "next/server";
import { oeffentlicheAnalyse, versiegleAnalyse } from "@/lib/llm/analyse-token";
import { analysiere } from "@/lib/llm/dienste";
import { fallKontextAsync } from "@/lib/llm/fall-kontext";
import { fehlerAntwort, fehler, vorbereiten } from "@/lib/llm/route-helfer";
import { hash } from "@/lib/llm/token";
import { erstatte, mitDeckel, verbrauche } from "@/lib/kontingent";
import { nutzerId } from "@/lib/nutzer";

export const runtime = "nodejs";
export const maxDuration = 90;

type Body = { fallId?: string; sachverhalt?: string; fallfrage?: string; hausarbeit?: boolean; fokus?: string[] };

export async function POST(req: Request) {
  const v = await vorbereiten<Body>(req, "analyse");
  if (!v.ok) return v.antwort;
  const ctx = await fallKontextAsync(v.body, await nutzerId());
  if (typeof ctx === "string") return fehler(ctx);
  const fokus = (v.body.fokus ?? []).map((f) => String(f).slice(0, 3000)).slice(0, 3);

  const userId = await nutzerId();
  let buchung;
  try {
    buchung = await verbrauche(userId, "training");
  } catch (e) {
    return fehlerAntwort(e); // nichts verbraucht → nichts erstatten
  }
  try {
    const analyse = await mitDeckel(userId, () => analysiere(ctx, {
      schluessel: v.schluessel,
      modell: v.modellDeep,
      hausarbeit: !!v.body.hausarbeit,
      fokus,
      // Analyse je Sachverhalt nur einmal erzeugen (Nachbereitung ist individuell, daher ohne Cache).
      cacheKey: fokus.length ? undefined : hash(`${ctx.fallId}|${ctx.sachverhalt}|${ctx.fallfrage}|${!!v.body.hausarbeit}`),
    }));
    return NextResponse.json({ analyseToken: versiegleAnalyse(analyse, ctx), analyse: oeffentlicheAnalyse(analyse) });
  } catch (e) {
    await erstatte(userId, buchung);
    return fehlerAntwort(e);
  }
}
