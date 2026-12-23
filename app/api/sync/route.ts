import { NextResponse } from "next/server";
import { store } from "@/lib/db";
import { fehler } from "@/lib/llm/route-helfer";
import { clientIp, pruefeRateLimit } from "@/lib/ratelimit";
import { aktuelleNutzerId } from "@/lib/sitzung";
import { MAX_PRO_ANFRAGE, MAX_WERT_BYTES, synchronisierbar } from "@/lib/sync-regeln";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Nur angemeldete Konten synchronisieren (anonym bleibt alles auf dem Gerät). */
async function konto() {
  const id = await aktuelleNutzerId();
  if (!id) return null;
  const k = await store().konto(id);
  return k.email ? { id, email: k.email } : null;
}

export async function GET() {
  const k = await konto();
  if (!k) return NextResponse.json({ angemeldet: false }, { status: 401 });
  const daten = await store().datenLesen(k.id);
  return NextResponse.json({ angemeldet: true, konto: k.email, daten }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(req: Request) {
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(req.url).host) return fehler("Ungültige Herkunft.", 403);
  const k = await konto();
  if (!k) return fehler("Nicht angemeldet.", 401);
  const rl = await pruefeRateLimit(`sync:${k.id}:${clientIp(req)}`, 240);
  if (!rl.ok) return fehler("Zu viele Synchronisierungen.", 429);
  const b = (await req.json().catch(() => null)) as { setzen?: Record<string, unknown>; loeschen?: string[] } | null;
  if (!b) return fehler("Ungültige Anfrage.");
  const setzen = Object.fromEntries(Object.entries(b.setzen ?? {}).filter(([s]) => synchronisierbar(s)));
  const loeschen = (b.loeschen ?? []).filter((s) => typeof s === "string" && synchronisierbar(s));
  if (Object.keys(setzen).length + loeschen.length > MAX_PRO_ANFRAGE) return fehler("Zu viele Einträge auf einmal.", 413);
  for (const [s, w] of Object.entries(setzen)) {
    if (w === undefined || JSON.stringify(w).length > MAX_WERT_BYTES) return fehler(`Eintrag zu groß: ${s}`, 413);
  }
  const zeit = await store().datenSchreiben(k.id, setzen, loeschen);
  return NextResponse.json({ ok: true, zeit });
}
