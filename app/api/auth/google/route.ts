import { NextResponse } from "next/server";
import { googleStart, PKCE_COOKIE } from "@/lib/auth";
import { clientIp, pruefeRateLimit } from "@/lib/ratelimit";
import { appUrl } from "@/lib/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Leitet zu Google weiter; der PKCE-Prüfwert liegt bis zur Rückkehr in einem kurzlebigen Cookie. */
export async function GET(req: Request) {
  const basis = appUrl(req);
  const rl = await pruefeRateLimit(`google:${clientIp(req)}`, 20);
  if (!rl.ok) return NextResponse.redirect(`${basis}/anmelden?fehler=google`);
  try {
    const { url, verifier } = await googleStart(basis, new URL(req.url).searchParams.get("weiter") ?? "/einstellungen");
    const res = NextResponse.redirect(url);
    res.cookies.set(PKCE_COOKIE, verifier, { httpOnly: true, secure: basis.startsWith("https"), sameSite: "lax", path: "/auth/callback", maxAge: 600 });
    return res;
  } catch (e) {
    console.error("Google-Start:", e);
    return NextResponse.redirect(`${basis}/anmelden?fehler=google`);
  }
}
