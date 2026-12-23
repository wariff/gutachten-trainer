import { NextResponse } from "next/server";
import { mussLehrendSein } from "@/lib/campus";
import { campusFehler } from "@/lib/campus-route";
import { store } from "@/lib/db";
import { nutzerId } from "@/lib/nutzer";

export const runtime = "nodejs";

/** Mitglied aus dem Kurs entfernen (gibt den Lizenzplatz frei). */
export async function DELETE(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { orgId?: string; userId?: string };
  try {
    const ich = await nutzerId();
    await mussLehrendSein(ich, String(b.orgId));
    if (b.userId === ich) return NextResponse.json({ fehler: "Du kannst dich nicht selbst entfernen." }, { status: 400 });
    await store().mitgliedEntfernen(String(b.orgId), String(b.userId));
    return NextResponse.json({ ok: true });
  } catch (e) {
    return campusFehler(e);
  }
}
