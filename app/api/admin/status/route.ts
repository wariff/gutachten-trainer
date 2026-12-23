import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { env, NAMEN, quelle } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const gleich = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const art = (k?: string) => (!k ? null : k.startsWith("sb_secret_") ? "sb_secret" : k.startsWith("sb_publishable_") ? "sb_publishable" : k.startsWith("eyJ") ? "jwt" : "unbekannt");

/** Betriebsdiagnose (nur mit ADMIN_SECRET): welche Variablen greifen und ob die Datenbank erreichbar ist. Keine Schlüsselwerte. */
export async function GET(req: Request) {
  const soll = process.env.ADMIN_SECRET;
  const ist = req.headers.get("x-admin-secret") ?? "";
  if (!soll || soll.length < 24 || !gleich(ist, soll)) return NextResponse.json({ fehler: "Nicht erlaubt." }, { status: 401 });
  const url = env.supabaseUrl();
  const key = env.supabaseService();
  let db: { ok: boolean; fehler?: string; faelle?: number } = { ok: false, fehler: "nicht konfiguriert" };
  if (url && key) {
    try {
      const r = await createClient(url, key, { auth: { persistSession: false } }).from("cases").select("id", { count: "exact", head: true });
      db = r.error ? { ok: false, fehler: r.error.message } : { ok: true, faelle: r.count ?? 0 };
    } catch (e) {
      db = { ok: false, fehler: String((e as Error).message ?? e) };
    }
  }
  return NextResponse.json({
    supabase: { urlQuelle: quelle(...NAMEN.url), host: url ? new URL(url).host : null, keyQuelle: quelle(...NAMEN.service), keyArt: art(key), db },
    gesetzt: ["ANTHROPIC_API_KEY", "ADMIN_SECRET", "STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "NEXT_PUBLIC_APP_URL", "AUTH_DEV_LINKS"].filter((n) => !!process.env[n]),
    stripeModus: process.env.STRIPE_SECRET_KEY?.startsWith("sk_live_") ? "live" : process.env.STRIPE_SECRET_KEY ? "test" : null,
  });
}
