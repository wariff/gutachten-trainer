import { NextResponse } from "next/server";
import { repAntworten } from "@/lib/agenten/repetitor";
import { mitDeckel } from "@/lib/kontingent";
import { fehler, fehlerAntwort, vorbereiten } from "@/lib/llm/route-helfer";
import { nutzerId } from "@/lib/nutzer";

export const runtime = "nodejs";
export const maxDuration = 120;

type Body = { id?: string; text?: string; hilfe?: boolean };

export async function POST(req: Request) {
  const v = await vorbereiten<Body>(req, "hinweis");
  if (!v.ok) return v.antwort;
  const text = (v.body.text ?? "").trim();
  if (!v.body.id || (!v.body.hilfe && (text.length < 1 || text.length > 2000))) return fehler("Nachricht fehlt oder ist zu lang.");
  const { id, hilfe } = v.body;
  try {
    const userId = await nutzerId();
    return NextResponse.json(await mitDeckel(userId, () => repAntworten({ userId, id, text, hilfe: !!hilfe, schluessel: v.schluessel })));
  } catch (e) {
    return fehlerAntwort(e);
  }
}
