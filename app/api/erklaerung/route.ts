import { NextResponse } from "next/server";
import { BETREIBER } from "@/lib/betreiber";
import { store } from "@/lib/db";
import { bestaetigungsText, pruefeErklaerung } from "@/lib/erklaerung";
import { fehler } from "@/lib/llm/route-helfer";
import { mailSenden } from "@/lib/mail";
import { clientIp, pruefeRateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";

/** Widerruf (§ 356a BGB) oder Kündigung (§ 312k BGB) entgegennehmen, auch ohne Anmeldung. */
export async function POST(req: Request) {
  const e = pruefeErklaerung((await req.json().catch(() => ({}))) ?? {});
  if (typeof e === "string") return fehler(e);
  if (!(await pruefeRateLimit(`erklaerung:${clientIp(req)}`, 10)).ok) return fehler("Zu viele Anfragen. Bitte versuche es in einer Stunde erneut oder schreib uns eine E-Mail.", 429);
  const eingang = new Date().toISOString();
  try {
    await store().erklaerungAnlegen({ ...e, eingang });
  } catch (err) {
    console.error("Erklärung nicht gespeichert:", (err as Error).message);
    return fehler("Deine Erklärung konnte nicht gespeichert werden. Bitte versuche es erneut oder schreib uns eine E-Mail.", 502);
  }
  const text = bestaetigungsText(e, eingang);
  const [mail] = await Promise.all([
    mailSenden(e.email, text.split("\n")[0], text),
    BETREIBER.email.startsWith("[") ? null : mailSenden(BETREIBER.email, `Neu: ${e.art === "widerruf" ? "Widerruf" : "Kündigung"} ${e.vertrag}`, text),
  ]);
  return NextResponse.json({ ok: true, text, mail });
}
