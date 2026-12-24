import { NextResponse } from "next/server";
import { istWegwerfAdresse, WEGWERF_TEXT } from "@/lib/wegwerf";
import { AuthFehler, authModus, istEmail, linkSenden } from "@/lib/auth";
import { fehler } from "@/lib/llm/route-helfer";
import { clientIp, pruefeRateLimit } from "@/lib/ratelimit";
import { appUrl } from "@/lib/stripe";

export const runtime = "nodejs";

/** Login-Link per E-Mail anfordern. */
export async function POST(req: Request) {
  const { email, weiter, nurBestehend } = (await req.json().catch(() => ({}))) as { email?: string; weiter?: string; nurBestehend?: boolean };
  const e = (email ?? "").trim().toLowerCase();
  if (!istEmail(e)) return fehler("Bitte eine gültige E-Mail-Adresse eingeben.");
  if (istWegwerfAdresse(e)) return fehler(WEGWERF_TEXT);
  const ip = await pruefeRateLimit(`login-ip:${clientIp(req)}`, 10);
  const adr = await pruefeRateLimit(`login-mail:${e}`, 5);
  if (!ip.ok || !adr.ok) return fehler("Zu viele Anfragen. Bitte später erneut versuchen.", 429);
  if (authModus() === "aus") return fehler("Login ist noch nicht eingerichtet.", 503);
  try {
    const r = await linkSenden(e, appUrl(req), weiter ?? "/einstellungen", nurBestehend === true);
    return NextResponse.json({ ok: true, ...r });
  } catch (err) {
    if (err instanceof AuthFehler) return fehler(err.message, err.status);
    console.error("Login-Link:", err);
    return fehler("Link konnte nicht gesendet werden.", 502);
  }
}
