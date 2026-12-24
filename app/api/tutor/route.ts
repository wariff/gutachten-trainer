import { NextResponse } from "next/server";
import { tutorGespraech } from "@/lib/agenten/orchestrator";
import { fehler, fehlerAntwort, vorbereiten } from "@/lib/llm/route-helfer";
import { aboSicherstellen, mitDeckel } from "@/lib/kontingent";
import { nutzerId } from "@/lib/nutzer";

export const runtime = "nodejs";
export const maxDuration = 60;

type Body = { abgabeId?: string; nachricht?: string; verlauf?: { rolle: "ich" | "tutor"; text: string }[] };

export async function POST(req: Request) {
  const v = await vorbereiten<Body>(req, "hinweis");
  if (!v.ok) return v.antwort;
  const nachricht = (v.body.nachricht ?? "").trim();
  const { abgabeId } = v.body;
  if (!abgabeId || nachricht.length < 2 || nachricht.length > 1500) return fehler("Nachricht fehlt oder ist zu lang.");
  const verlauf = (v.body.verlauf ?? [])
    .filter((x) => (x.rolle === "ich" || x.rolle === "tutor") && typeof x.text === "string")
    .map((x) => ({ rolle: x.rolle, text: x.text.slice(0, 1500) }));
  try {
    const userId = await nutzerId();
    await aboSicherstellen(userId, "Rückfragen an den Tutor");
    const antwort = await mitDeckel(userId, () => tutorGespraech({ userId, schluessel: v.schluessel, abgabeId, verlauf, nachricht }));
    return NextResponse.json(antwort);
  } catch (e) {
    return fehlerAntwort(e);
  }
}
