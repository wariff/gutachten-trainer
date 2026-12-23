import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { store } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const gleich = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Qualitätsprotokoll (nur mit ADMIN_SECRET): letzte Beanstandungen und Häufigkeit je Agent/Prüfung. */
export async function GET(req: Request) {
  const soll = process.env.ADMIN_SECRET;
  const ist = req.headers.get("x-admin-secret") ?? "";
  if (!soll || soll.length < 24 || !gleich(ist, soll)) return NextResponse.json({ fehler: "Nicht erlaubt." }, { status: 401 });
  const limit = Math.min(500, Math.max(1, Number(new URL(req.url).searchParams.get("limit")) || 100));
  const eintraege = await store().protokoll(limit);
  const haeufigkeit: Record<string, number> = {};
  for (const e of eintraege) haeufigkeit[`${e.agent} · ${e.pruefung}`] = (haeufigkeit[`${e.agent} · ${e.pruefung}`] ?? 0) + 1;
  return NextResponse.json({ anzahl: eintraege.length, haeufigkeit, eintraege });
}
