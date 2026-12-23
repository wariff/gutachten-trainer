import { NextResponse } from "next/server";
import { istWegwerfAdresse, WEGWERF_TEXT } from "@/lib/wegwerf";
import { AuthFehler, anmeldungAbschliessen, istEmail, passwortAnmelden, passwortSetzen, passwortVergessen, registrieren, sichererPfad } from "@/lib/auth";
import { store } from "@/lib/db";
import { fehler } from "@/lib/llm/route-helfer";
import { clientIp, pruefeRateLimit } from "@/lib/ratelimit";
import { aktuelleNutzerId } from "@/lib/sitzung";
import { appUrl } from "@/lib/stripe";

export const runtime = "nodejs";

type Anfrage = { aktion?: "anmelden" | "registrieren" | "vergessen" | "setzen"; email?: string; passwort?: string; weiter?: string };

/** Anmelden, Registrieren, Passwort vergessen und Passwort festlegen. */
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(req.url).host) return fehler("Ungültige Herkunft.", 403);
  const b = (await req.json().catch(() => ({}))) as Anfrage;
  const passwort = String(b.passwort ?? "");
  const weiter = sichererPfad(b.weiter);
  const ip = await pruefeRateLimit(`pw-ip:${clientIp(req)}`, 20);
  if (!ip.ok) return fehler("Zu viele Versuche. Bitte warte kurz.", 429);

  try {
    if (b.aktion === "setzen") {
      const id = await aktuelleNutzerId();
      const konto = id ? await store().konto(id) : null;
      if (!konto?.authId) return fehler("Bitte melde dich zuerst an.", 401);
      await passwortSetzen(konto.authId, passwort);
      return NextResponse.json({ ok: true });
    }

    const email = String(b.email ?? "").trim().toLowerCase();
    if (!istEmail(email)) return fehler("Bitte eine gültige E-Mail-Adresse eingeben.");
    const adr = await pruefeRateLimit(`pw-mail:${b.aktion}:${email}`, b.aktion === "anmelden" ? 10 : 5);
    if (!adr.ok) return fehler("Zu viele Versuche für diese Adresse. Bitte später erneut versuchen.", 429);

    if (b.aktion === "anmelden") {
      const n = await passwortAnmelden(email, passwort);
      await anmeldungAbschliessen(n.authId, n.email);
      return NextResponse.json({ ziel: `${weiter}${weiter.includes("?") ? "&" : "?"}login=ok` });
    }
    if (b.aktion === "registrieren") {
      if (istWegwerfAdresse(email)) return fehler(WEGWERF_TEXT);
      await registrieren(email, passwort, appUrl(req), weiter);
      return NextResponse.json({ ok: true, bestaetigen: true });
    }
    if (b.aktion === "vergessen") {
      await passwortVergessen(email, appUrl(req));
      return NextResponse.json({ ok: true });
    }
    return fehler("Unbekannte Aktion.");
  } catch (e) {
    if (e instanceof AuthFehler) return fehler(e.message, e.status);
    console.error("Passwort-Login:", e);
    return fehler("Das hat gerade nicht geklappt. Bitte versuche es erneut.", 502);
  }
}
