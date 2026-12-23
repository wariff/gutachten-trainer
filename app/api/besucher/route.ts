import { NextResponse } from "next/server";
import { uebersicht } from "@/lib/besucher";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Öffentliche Tagessummen für das Home-Bildschirm-Widget. Keine Kennungen, kein Personenbezug. */
export async function GET() {
  try {
    return NextResponse.json({ aktiv: true, ...(await uebersicht()) }, { headers: { "Cache-Control": "public, s-maxage=30" } });
  } catch (e) {
    console.error("Besucherübersicht:", (e as Error).message);
    return NextResponse.json({ aktiv: false, tage: [], seiten: [] });
  }
}
