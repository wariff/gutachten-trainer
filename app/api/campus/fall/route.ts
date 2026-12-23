import { NextResponse } from "next/server";
import { kursFallAnlegen } from "@/lib/campus";
import { campusFehler } from "@/lib/campus-route";
import { nutzerId } from "@/lib/nutzer";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  try {
    const gebiet = ["zivil", "straf", "oeffentlich"].includes(String(b.rechtsgebiet)) ? (b.rechtsgebiet as "zivil") : "zivil";
    const f = await kursFallAnlegen(await nutzerId(), String(b.orgId ?? ""), {
      titel: String(b.titel ?? ""), rechtsgebiet: gebiet, sachverhalt: String(b.sachverhalt ?? ""), fallfrage: String(b.fallfrage ?? ""),
      loesungsskizze: String(b.loesungsskizze ?? ""), konzepte: Array.isArray(b.konzepte) ? b.konzepte.map(String) : [],
    });
    return NextResponse.json({ id: f.id, titel: f.titel });
  } catch (e) {
    return campusFehler(e);
  }
}
