import { NextResponse } from "next/server";
import { ADMIN_COOKIE, adminCookieOptionen, adminSecretStimmt, adminToken } from "@/lib/admin";
import { clientIp, pruefeRateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";

/** Betreiber-Anmeldung mit dem ADMIN_SECRET; setzt ein signiertes Cookie für 12 Stunden. */
export async function POST(req: Request) {
  const rl = await pruefeRateLimit(`admin-login:${clientIp(req)}`, 5);
  const gesamt = await pruefeRateLimit("admin-login:gesamt", 30);
  if (!rl.ok || !gesamt.ok) return NextResponse.json({ fehler: "Zu viele Versuche. Bitte später erneut." }, { status: 429 });
  const { secret } = (await req.json().catch(() => ({}))) as { secret?: string };
  const token = adminSecretStimmt(String(secret ?? "")) ? adminToken() : null;
  if (!token) return NextResponse.json({ fehler: "Zugang nicht korrekt." }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, token, adminCookieOptionen());
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(ADMIN_COOKIE);
  return res;
}
