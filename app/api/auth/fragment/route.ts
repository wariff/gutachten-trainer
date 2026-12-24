import { NextResponse } from "next/server";
import { anmeldungOderWarteliste, sichererPfad, zugriffstokenPruefen } from "@/lib/auth";
import { fehler } from "@/lib/llm/route-helfer";
import { clientIp, pruefeRateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";

/** Nimmt das Zugriffstoken aus der Standard-Login-Mail entgegen (nur von derselben Seite). */
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(req.url).host) return fehler("Ungültige Herkunft.", 403);
  const rl = await pruefeRateLimit(`fragment:${clientIp(req)}`, 20);
  if (!rl.ok) return fehler("Zu viele Versuche.", 429);
  const { access_token, weiter } = (await req.json().catch(() => ({}))) as { access_token?: string; weiter?: string };
  const nutzer = await zugriffstokenPruefen(String(access_token ?? ""));
  if (!nutzer) return fehler("Link ungültig oder abgelaufen.", 401);
  if (!(await anmeldungOderWarteliste(nutzer.authId, nutzer.email))) return NextResponse.json({ ziel: "/registrieren?fehler=warteliste" });
  const ziel = sichererPfad(weiter);
  return NextResponse.json({ ziel: `${ziel}${ziel.includes("?") ? "&" : "?"}login=ok` });
}
