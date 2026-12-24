import { NextResponse } from "next/server";
import { kontoZaehlen } from "@/lib/besucher";
import { store } from "@/lib/db";
import { istEmail } from "@/lib/email";
import { fehler } from "@/lib/llm/route-helfer";
import { mailBereit } from "@/lib/mail";
import { clientIp, pruefeRateLimit } from "@/lib/ratelimit";
import { WARTELISTE_TEXT } from "@/lib/start";
import { wartelisteMail } from "@/lib/warteliste";
import { istWegwerfAdresse, WEGWERF_TEXT } from "@/lib/wegwerf";

export const runtime = "nodejs";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Eintragen. Die Antwort verrät nicht, ob die Adresse schon auf der Liste steht. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as { email?: unknown } | null;
  const email = String(b?.email ?? "").trim().toLowerCase();
  if (!istEmail(email)) return fehler("Bitte eine gültige E-Mail-Adresse eingeben.");
  if (istWegwerfAdresse(email)) return fehler(WEGWERF_TEXT);
  // Im WLAN einer Uni teilen sich viele eine IP-Adresse, deshalb das höhere Limit.
  const [ip, adr] = [await pruefeRateLimit(`warteliste-ip:${clientIp(req)}`, 60), await pruefeRateLimit(`warteliste-mail:${email}`, 3)];
  if (!ip.ok || !adr.ok) return fehler("Zu viele Anfragen. Bitte versuche es in einer Stunde erneut.", 429);
  if (!mailBereit()) return fehler("Die Warteliste ist gerade nicht erreichbar. Bitte versuche es später erneut.", 503);
  try {
    const { token, bestaetigt, neu } = await store().wartelisteEintragen(email, WARTELISTE_TEXT);
    if (neu) await kontoZaehlen(); // Herkunft wie bei neuen Konten, nur als Tagessumme
    if (!(await wartelisteMail(email, token, bestaetigt))) return fehler("Die Bestätigungsmail konnte nicht gesendet werden. Bitte versuche es erneut.", 502);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Warteliste:", (e as Error).message);
    return fehler("Das hat gerade nicht geklappt. Bitte versuche es erneut.", 502);
  }
}

/** Bestätigen (PUT) und Abmelden (DELETE) über den Link in der Mail. */
async function perLink(req: Request, tun: (token: string) => Promise<boolean>) {
  const token = new URL(req.url).searchParams.get("t") ?? "";
  if (!UUID.test(token)) return fehler("Der Link ist unvollständig.");
  if (!(await pruefeRateLimit(`warteliste-link:${clientIp(req)}`, 60)).ok) return fehler("Zu viele Anfragen. Bitte versuche es in einer Stunde erneut.", 429);
  return (await tun(token)) ? NextResponse.json({ ok: true }) : fehler("Diesen Eintrag gibt es nicht mehr. Trag dich einfach neu ein.", 404);
}
export const PUT = (req: Request) => perLink(req, (t) => store().wartelisteBestaetigen(t));
export const DELETE = (req: Request) => perLink(req, async (t) => (await store().wartelisteAbmelden(t), true));
